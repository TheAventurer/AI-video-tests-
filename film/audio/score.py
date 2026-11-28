#!/usr/bin/env python3
"""Original score + sound design for 'Florida Keys, 2045'. Writes audio/mix.wav (48k stereo, 60s)."""
import numpy as np
from scipy import signal
from scipy.io import wavfile
import os

SR = 48000
DUR = 60.0
N = int(SR * DUR)
rng = np.random.default_rng(7)
OUT = os.path.join(os.path.dirname(__file__), 'mix.wav')

# shot starts (must match the film timeline)
T = dict(establish=0.0, tracking=6.0, reading=10.0, insert=15.0, glance=17.6, pov=19.6, back=21.9,
         tav=23.5, drone=29.1, stairs1=33.7, stairs2=38.7, bed=43.2, fit=48.2, smile=51.0, nod=53.9, end=56.2)

def tt(n): return np.arange(n) / SR
def sec(a, b): return int(a * SR), int(b * SR)
def bp(x, lo, hi, order=2): return signal.sosfilt(signal.butter(order, [lo, hi], 'bandpass', fs=SR, output='sos'), x)
def lp(x, f, order=2): return signal.sosfilt(signal.butter(order, f, 'lowpass', fs=SR, output='sos'), x)
def hp(x, f, order=2): return signal.sosfilt(signal.butter(order, f, 'highpass', fs=SR, output='sos'), x)
def noise(n): return rng.standard_normal(n)
def pink(n):
    X = np.fft.rfft(noise(n)); f = np.fft.rfftfreq(n, 1 / SR); f[0] = 1
    y = np.fft.irfft(X / np.sqrt(f), n); return y / (np.std(y) + 1e-9)
def brown(n):
    y = np.cumsum(noise(n)); y = hp(y, 20); return y / (np.std(y) + 1e-9)
def smoothstep(x): x = np.clip(x, 0, 1); return x * x * (3 - 2 * x)
def env_curve(points, n):
    """piecewise-linear envelope from [(time, value), ...] in seconds over whole film"""
    ts = np.array([p[0] for p in points]); vs = np.array([p[1] for p in points])
    return np.interp(tt(n), ts, vs)

music = np.zeros((N, 2)); sfx = np.zeros((N, 2)); amb = np.zeros((N, 2))

def add(buf, start, sig, gain=1.0, pan=0.0):
    i0 = int(start * SR)
    if i0 >= N: return
    if sig.ndim == 1:
        l = np.cos((pan + 1) * np.pi / 4); r = np.sin((pan + 1) * np.pi / 4)
        sig = np.stack([sig * l * 1.414, sig * r * 1.414], 1)
    if i0 < 0: sig = sig[-i0:]; i0 = 0
    n = min(len(sig), N - i0)
    buf[i0:i0 + n] += sig[:n] * gain

def mtof(m): return 440.0 * 2 ** ((m - 69) / 12)

# ======================================================================================
# MUSIC
# ======================================================================================
B = 60 / 70 * 4  # bar length (s)
DADD9 = [38, 50, 57, 62, 64, 66]; BM7 = [35, 47, 54, 57, 62, 66]; GMAJ7 = [31, 43, 50, 54, 59, 62]
ASUS = [33, 45, 52, 57, 62, 64]; A_ = [33, 45, 52, 57, 61, 64]; DF = [42, 50, 57, 62, 66]; EM7 = [28, 40, 47, 55, 62, 66]
chords = [(0.0, DADD9), (3.43, BM7), (6.86, GMAJ7), (10.29, ASUS), (13.71, DF), (17.14, BM7), (20.57, GMAJ7), (24.0, ASUS),
          (27.43, DADD9), (30.86, BM7), (34.29, GMAJ7), (37.71, A_), (41.14, BM7), (44.57, GMAJ7), (48.0, EM7),
          (51.2, ASUS), (52.4, A_), (53.9, GMAJ7), (56.2, DADD9), (61.0, DADD9)]

def pad_note(m, dur, att=1.6, rel=2.2):
    n = int((dur + rel) * SR); t = tt(n); f = mtof(m)
    sig = np.zeros(n)
    for d in (-0.08, 0.0, 0.07):  # detune in semitones
        ph = 2 * np.pi * f * 2 ** (d / 12) * t + rng.random() * 6
        saw = 2 * ((ph / (2 * np.pi)) % 1) - 1
        sig += 0.6 * saw + 0.4 * np.sin(ph)
    sig = lp(sig, min(2400, f * 5))
    e = np.minimum(1, t / att) * np.where(t < dur, 1, np.exp(-(t - dur) / (rel / 3)))
    return sig * e / 3

def piano_note(m, vel=0.6, dur=3.0):
    f = mtof(m); n = int(dur * SR); t = tt(n)
    sig = np.zeros(n)
    B_inh = 0.0004
    for k in range(1, 9):
        fk = f * k * np.sqrt(1 + B_inh * k * k)
        if fk > 12000: break
        dec = 2.8 / (1 + 0.6 * k) * (1.0 if f < 400 else 0.75)
        sig += (0.8 / k ** 1.3) * np.sin(2 * np.pi * fk * t + rng.random()) * np.exp(-t / dec)
    sig *= np.minimum(1, t / 0.006)
    ham = lp(noise(int(0.02 * SR)), 2500) * np.exp(-np.arange(int(0.02 * SR)) / (0.004 * SR)) * 0.15
    sig[:len(ham)] += ham
    sig = lp(sig, 2000 + vel * 3000)  # felt
    return sig * vel

def mallet(m, vel=0.5, dur=1.4):
    f = mtof(m); n = int(dur * SR); t = tt(n)
    sig = np.sin(2 * np.pi * f * t) * np.exp(-t / 0.45) + 0.35 * np.sin(2 * np.pi * f * 3.93 * t) * np.exp(-t / 0.08) + 0.12 * np.sin(2 * np.pi * f * 9.2 * t) * np.exp(-t / 0.03)
    return sig * np.minimum(1, t / 0.002) * vel

def bell(m, vel=0.3, dur=3.5):
    f = mtof(m); n = int(dur * SR); t = tt(n)
    sig = sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t / d) for r, a, d in [(1, 1, 1.6), (2.76, 0.5, 0.7), (5.4, 0.25, 0.35), (8.93, 0.12, 0.2)])
    return sig * np.minimum(1, t / 0.002) * vel

# section dynamics for the pad
pad_gain = env_curve([(0, 0), (1.0, 0.5), (6, 0.55), (10, 0.42), (23.5, 0.45), (29, 0.5), (43, 0.55), (48, 0.45), (51.2, 0.6), (53, 0.75), (56.2, 0.8), (59.3, 0.6), (60, 0)], N)
for i in range(len(chords) - 1):
    t0, ch = chords[i]; t1 = chords[i + 1][0]
    if t0 >= DUR: break
    dur = t1 - t0
    for j, m in enumerate(ch):
        if j == 0:  # bass
            n = int((dur + 1.0) * SR); t = tt(n); f = mtof(m + 12)
            sig = (np.sin(2 * np.pi * f * t) + 0.25 * np.sin(4 * np.pi * f * t)) * np.minimum(1, t / 0.4) * np.where(t < dur, 1, np.exp(-(t - dur) / 0.3))
            add(music, t0, sig, 0.22)
        else:
            add(music, t0, pad_note(m, dur), 0.07, pan=(j - 3) * 0.25)
music *= pad_gain[:, None]

# piano arpeggios (density by section) — 8th notes at 70bpm
q = 60 / 70
def chord_at(t):
    c = chords[0][1]
    for t0, ch in chords:
        if t0 <= t: c = ch
    return c
pattern = [0, 2, 1, 3, 2, 1, 3, 4]
step_t = 1.6; i = 0
while step_t < 56.0:
    sec_name = 'open' if step_t < 6 else 'drive' if step_t < 23.5 else 'keys' if step_t < 43.2 else 'room'
    sub = q if sec_name in ('open', 'room') else q / 2
    ch = [m for m in chord_at(step_t)[1:]]
    tones = sorted(set([m + 12 if m < 60 else m for m in ch]))
    m = tones[pattern[i % len(pattern)] % len(tones)]
    vel = {'open': 0.35, 'drive': 0.28, 'keys': 0.3, 'room': 0.36}[sec_name] * (0.85 + 0.3 * rng.random())
    if sec_name == 'room' and i % 4 == 3: pass
    else: add(music, step_t + rng.normal(0, 0.006), piano_note(m, vel), 0.55, pan=(m - 66) / 14)
    step_t += sub; i += 1
# bedroom melody (simple, tender)
melody = [(43.6, 74, 0.4), (44.5, 73, 0.32), (45.4, 71, 0.34), (47.1, 69, 0.38), (48.6, 71, 0.3), (49.5, 69, 0.3), (50.3, 66, 0.32),
          (52.4, 73, 0.42), (53.2, 74, 0.45), (54.6, 76, 0.38), (55.5, 78, 0.4)]
for t0, m, v in melody: add(music, t0, piano_note(m, v, 4.0), 0.7, pan=0.1)
# mallet ostinato (Keys flavour) during Tavernier + stairs
mt = 23.6
while mt < 43.0:
    ch = chord_at(mt)[1:]
    m = sorted([x + 12 for x in ch])[int((mt * 3.1) % len(ch))]
    v = 0.18 * (0.8 + 0.4 * rng.random()) * min(1, (mt - 23.6) / 2) * min(1, (43.0 - mt) / 1.5)
    add(music, mt + q / 4, mallet(m, v), 1.0, pan=np.sin(mt) * 0.5)
    mt += q / 2
# soft pulse (muted plucks) during the drive
pt = 6.0
while pt < 23.4:
    ch = chord_at(pt)
    m = ch[1] + 12
    n = int(0.3 * SR); t = tt(n)
    sig = np.sin(2 * np.pi * mtof(m) * t) * np.exp(-t / 0.06) + 0.3 * np.sin(4 * np.pi * mtof(m) * t) * np.exp(-t / 0.03)
    add(music, pt, sig * 0.06 * min(1, (pt - 6) / 1.5), 1.0, pan=-0.3)
    pt += q / 2
# end: chord bloom + bells
for k, m in enumerate([74, 78, 81, 86]): add(music, 56.4 + k * 0.32, bell(m, 0.12), 1.0, pan=-0.4 + k * 0.25)
for k, m in enumerate([62, 66, 69, 74]): add(music, 56.25 + k * 0.08, piano_note(m, 0.4, 4.0), 0.6)
# smile swell: lift chord sparkle
for k, m in enumerate([73, 76, 81]): add(music, 52.4 + k * 0.18, bell(m, 0.07), 1.0, pan=0.3 - k * 0.3)

# reverb for music
def reverb(x, secs=2.8, mix=0.35, pre=0.02, damp=4000):
    n = int(secs * SR); t = tt(n)
    irL = noise(n) * np.exp(-t / (secs / 6)); irR = noise(n) * np.exp(-t / (secs / 6))
    irL = lp(irL, damp); irR = lp(irR, damp)
    irL[:int(pre * SR)] = 0; irR[:int(pre * SR)] = 0
    irL /= np.sqrt(np.sum(irL ** 2)); irR /= np.sqrt(np.sum(irR ** 2))
    wl = signal.fftconvolve(x[:, 0], irL)[:len(x)]; wr = signal.fftconvolve(x[:, 1], irR)[:len(x)]
    return x * (1 - mix) + np.stack([wl, wr], 1) * mix * 1.6
music = reverb(music, 3.2, 0.38)

# ======================================================================================
# AMBIENCE
# ======================================================================================
# ocean waves: brown noise with slow swells + crest hiss
def waves(n, level, period=6.0, seed_shift=0.0):
    t = tt(n)
    sw = 0.55 + 0.45 * np.sin(2 * np.pi * t / period + seed_shift) * np.sin(2 * np.pi * t / (period * 1.7) + 1)
    low = lp(brown(n), 500) * sw
    crest = bp(noise(n), 1500, 6000) * np.clip(sw - 0.5, 0, 1) ** 2 * 0.6
    return (low + crest) * level
w = np.stack([waves(N, 1.0), waves(N, 1.0, 6.7, 2.0)], 1)
wave_gain = env_curve([(0, 0.0), (0.8, 0.12), (6, 0.12), (6.01, 0.05), (10, 0.03), (10.01, 0.0), (19.6, 0.0), (19.61, 0.05), (21.9, 0.05), (21.91, 0), (23.5, 0), (23.51, 0.09), (29.1, 0.09), (33.7, 0.08), (43.2, 0.03), (56.2, 0.035), (56.21, 0.08), (60, 0.0)], N)
amb += w * wave_gain[:, None]
# wind
wind = np.stack([bp(pink(N), 250, 1800), bp(pink(N), 250, 1800)], 1) * (0.6 + 0.4 * np.sin(2 * np.pi * tt(N) / 9))[:, None]
wind_gain = env_curve([(0, 0), (1, 0.035), (6, 0.04), (6.01, 0.09), (10, 0.09), (10.01, 0.0), (19.6, 0), (19.61, 0.06), (21.9, 0.06), (21.91, 0), (23.5, 0), (23.51, 0.03), (43.2, 0.03), (43.21, 0.0), (56.2, 0), (56.21, 0.02), (60, 0)], N)
amb += wind * wind_gain[:, None]
# palm rustle (leaf flutter)
rust = bp(noise(N), 2000, 8000) * np.abs(lp(noise(N), 18)) * 1.8
rust_gain = env_curve([(23.5, 0), (23.51, 0.025), (29.1, 0.03), (29.11, 0.07), (32.6, 0.09), (33.7, 0.03), (43.2, 0.025), (43.21, 0), (56.2, 0), (56.21, 0.012), (60, 0)], N)
amb += np.stack([rust, np.roll(rust, 3000)], 1) * rust_gain[:, None]
# room tone (bedroom)
room = lp(pink(N), 300) * 0.5
amb += np.stack([room, room], 1) * env_curve([(43.2, 0), (43.21, 0.01), (56.2, 0.01), (56.21, 0)], N)[:, None]
# dusk crickets
def crickets(n):
    t = tt(n); s = np.zeros(n)
    for f, rate, ph in [(4600, 3.1, 0), (5200, 2.6, 1.3), (4100, 3.6, 2.1)]:
        gate = (np.sin(2 * np.pi * rate * t + ph) > 0.6) * (np.sin(2 * np.pi * 38 * t) > 0)
        s += np.sin(2 * np.pi * f * t) * lp(gate.astype(float), 400)
    return s
cr = crickets(int(4 * SR)) * 0.012
add(amb, 56.2, np.stack([cr, np.roll(cr, 900)], 1) * np.minimum(1, tt(len(cr)) / 0.8)[:, None])

# ======================================================================================
# SFX helpers
# ======================================================================================
def thump(f=70, d=0.18, click=0.3):
    n = int(d * SR); t = tt(n)
    s = np.sin(2 * np.pi * (f * (1 + 0.6 * np.exp(-t / 0.02))) * t) * np.exp(-t / (d / 4))
    c = bp(noise(n), 1500, 9000) * np.exp(-t / 0.003) * click
    return s + c
def knock(lo=350, hi=1100, d=0.09, a=1.0):
    n = int(d * SR); t = tt(n)
    return bp(noise(n), lo, hi) * np.exp(-t / (d / 5)) * a * 3
def whoosh(d=0.35, lo=300, hi=3000, peak=0.5):
    n = int(d * SR); t = tt(n) / d
    e = np.exp(-((t - peak) / 0.18) ** 2)
    return bp(noise(n), lo, hi) * e
def S(*xs):
    n = max(len(x) for x in xs); o = np.zeros(n)
    for x in xs: o[:len(x)] += x
    return o
def beep(f, d=0.12):
    n = int(d * SR); t = tt(n)
    return (np.sin(2 * np.pi * f * t) + 0.2 * np.sin(4 * np.pi * f * t)) * np.minimum(1, t / 0.004) * np.exp(-t / (d / 2.5))

# ---------- S1: gulls, pelican wing whooshes, distant van ----------
def gull(t0, pan):
    for k in range(3):
        d = 0.26 + 0.05 * k; n = int(d * SR); t = tt(n)
        f = 1300 + 900 * np.sin(np.pi * t / d) ** 0.7 - 300 * t / d
        ph = 2 * np.pi * np.cumsum(f) / SR
        s = (np.sin(ph) + 0.4 * np.sin(2 * ph) + 0.2 * np.sin(3 * ph)) * np.sin(np.pi * t / d) ** 1.5
        add(sfx, t0 + k * 0.34, bp(s, 800, 5000), 0.025, pan)
gull(1.3, -0.6); gull(4.1, 0.5); gull(24.6, 0.7); gull(57.0, -0.5)
for (a, b, ph) in [(0.5, 1.9, 0), (2.6, 3.9, 1.7), (1.2, 2.5, 3.1), (3.6, 5.0, 4.4), (0.2, 1.4, 5.2)]:
    tb = a + 0.2
    while tb < b - 0.2:
        add(sfx, tb, whoosh(0.3, 200, 1200, 0.45), 0.012, 0.3); tb += 1 / 1.9
# distant van hum on the bridge
n = int(6 * SR); t = tt(n)
hum = (np.sin(2 * np.pi * 180 * t) + 0.5 * np.sin(2 * np.pi * 360 * t)) * 0.004 * np.minimum(1, t / 2) + bp(noise(n), 300, 1500) * 0.006 * np.minimum(1, t / 3)
add(sfx, 0, hum, 1.0, 0.2)

# ---------- S2: van alongside ----------
s0, s1 = 6.0, 10.0
n = int((s1 - s0 + 0.3) * SR); t = tt(n)
road = bp(noise(n), 150, 2500) * 0.09 + lp(brown(n), 200) * 0.06
whine = (np.sin(2 * np.pi * 420 * t + 0.5 * np.sin(2 * np.pi * 3 * t)) * 0.012 + np.sin(2 * np.pi * 840 * t) * 0.005)
fade = np.minimum(1, t / 0.05) * np.minimum(1, (len(t) / SR - t) / 0.08)
add(sfx, s0, (road + whine) * fade, 1.0, 0.0)
k = 0
while True:
    tj = s0 + 0.35 + k * 18 / 22
    if tj > s1: break
    add(sfx, tj, thump(58, 0.16, 0.6), 0.16, 0.1); add(sfx, tj + 3.6 / 22, thump(62, 0.14, 0.5), 0.13, -0.1); k += 1
k = 0
while True:
    tp = s0 + 0.6 + k * 36 / 22
    if tp > s1: break
    add(sfx, tp, whoosh(0.4, 400, 4000), 0.07, -0.2); k += 1

# ---------- S3–S7: interior ----------
s0, s1 = T['reading'], T['tav']
n = int((s1 - s0) * SR); t = tt(n)
cabin = lp(noise(n), 350) * 0.06 + lp(brown(n), 120) * 0.05 + np.sin(2 * np.pi * 210 * t) * 0.003
# brighter outside sound in the POV
pov_env = np.interp(t + s0, [T['pov'] - 0.01, T['pov'], T['back'], T['back'] + 0.01], [0, 1, 1, 0])
cabin_bright = bp(noise(n), 300, 3000) * 0.05 * pov_env
fade = np.minimum(1, t / 0.03) * np.minimum(1, (len(t) / SR - t) / 0.05)
add(sfx, s0, (cabin + cabin_bright) * fade, 1.0)
tj = s0 + (0.82 - 0.3)
while tj < s1:
    add(sfx, tj, lp(thump(55, 0.18, 0.2), 500), 0.11, 0.0); tj += 0.82
ts = s0 + 0.62 * 0.6
while ts < s1:
    g = 0.06 if T['pov'] <= ts < T['back'] else 0.025
    add(sfx, ts, lp(whoosh(0.3, 300, 2500), 1800 if g < 0.05 else 6000), g, 0.3); ts += 0.62
# tablet: tick + swipe
add(sfx, 15.25, beep(2400, 0.03), 0.02, -0.2)
add(sfx, 15.3, bp(noise(int(0.5 * SR)), 2000, 7000) * np.sin(np.pi * tt(int(0.5 * SR)) / 0.5) ** 2, 0.012, -0.2)
add(sfx, 23.0, beep(2400, 0.03), 0.015, -0.2)

# ---------- S8: van arrives, drone approaches ----------
s0 = T['tav']
n = int(3.2 * SR); t = tt(n)
v = np.clip(1 - t / 2.9, 0, 1)  # speed fraction
ph = 2 * np.pi * np.cumsum(180 + 260 * v) / SR
mot = (np.sin(ph) * 0.01 + np.sin(2 * ph) * 0.004) * v
crunch = hp(noise(n), 1200) * (np.abs(lp(noise(n), 60)) * 6) ** 2 * 0.02 * v + bp(noise(n), 200, 1200) * 0.03 * v
add(sfx, s0, (mot + crunch) * np.minimum(1, t / 0.4), 4.0, -0.3)
add(sfx, s0 + 2.85, beep(2900, 0.18) * 0.4, 0.03, -0.1)  # tiny brake squeak
add(sfx, s0 + 3.0, lp(noise(int(0.4 * SR)), 300) * np.exp(-tt(int(0.4 * SR)) / 0.12), 0.05, 0)  # suspension settle
add(sfx, s0 + 3.3, knock(200, 600, 0.12), 0.03, 0)

# drone rotor sound: buzz with distance & doppler
def drone_track(t0, t1, dist_fn, pitch_fn):
    n = int((t1 - t0) * SR); t = tt(n)
    d = dist_fn(t); p = pitch_fn(t)
    f0 = 150 * p
    ph = 2 * np.pi * np.cumsum(f0) / SR
    buzz = sum((1 / k) * np.sin(k * ph + k) for k in range(1, 9))
    buzz += 0.5 * np.sin(ph * 1.33 + 2) + 0.3 * np.sin(ph * 2.71)
    nz = bp(noise(n), 400, 5000) * 0.8
    amp = 1 / (1 + (d / 1.0) ** 2)
    sig = lp(buzz, 3000) * 0.5 + nz
    return sig * amp
# approach during S8: distance from 30 -> 6 (arbitrary units), pitch slightly higher while approaching
def d8(t): return np.interp(t, [0, 0.8, 5.6], [40, 30, 5.5])
def p8(t): return np.interp(t, [0, 3, 5.6], [1.06, 1.03, 1.0])
add(sfx, s0, drone_track(0, 5.6, d8, p8), 5.0, 0.5)
# ---------- S9: hover, winch, drop, lid, beep, lift-off ----------
s0 = T['drone']
def d9(t): return np.interp(t, [0, 3.3, 3.5, 4.6], [3.2, 3.2, 3.1, 9])
def p9(t): return np.interp(t, [0, 3.3, 3.5, 3.9, 4.6], [1.0, 1.0, 0.97, 1.12, 1.06]) * (1 + 0.004 * np.sin(2 * np.pi * 1.3 * t))
add(sfx, s0, drone_track(0, 4.6, d9, p9), 1.6, 0.1)
def winch(d, f=650):
    n = int(d * SR); t = tt(n)
    s = (np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 2.02 * t)) * (0.7 + 0.3 * np.sin(2 * np.pi * 31 * t))
    return s * np.minimum(1, t / 0.05) * np.minimum(1, (d - t) / 0.05)
add(sfx, s0 + 0.35, winch(1.35, 560), 0.04, 0.1)
add(sfx, s0 + 2.25, winch(0.45, 820), 0.045, 0.1)
add(sfx, s0 + 1.95, S(thump(110, 0.12, 0.4), knock(300, 900, 0.08, 0.6)), 0.3, -0.05)  # package into locker
add(sfx, s0 + 2.85, S(thump(140, 0.1, 0.8), knock(500, 1800, 0.06, 0.8)), 0.26, -0.05)  # lid clunk
add(sfx, s0 + 3.05, knock(800, 2500, 0.04, 0.5), 0.03, -0.05)
add(sfx, s0 + 3.15, beep(1760, 0.11), 0.07, -0.05); add(sfx, s0 + 3.28, beep(2349, 0.16), 0.07, -0.05)

# ---------- S10 / S10b: stairs ----------
def robot_steps(t_start, sR, t_len, tag):
    tl = np.arange(0, t_len, 1 / 400)
    s = np.array([sR(x) for x in tl])
    fr = s - np.floor(s)
    for i in range(1, len(tl)):
        # landing when phase crosses 0.82
        if fr[i - 1] < 0.82 <= fr[i] or (np.floor(s[i]) > np.floor(s[i - 1]) and fr[i] >= 0.82):
            tg = t_start + tl[i]
            add(sfx, tg, thump(75, 0.22, 0.4), 0.4, -0.15)
            add(sfx, tg, knock(250, 800, 0.12, 1.0), 0.16, -0.15)
            add(sfx, tg + 0.01, knock(2500, 6000, 0.02, 0.3), 0.06, -0.15)  # metallic tick
            if rng.random() < 0.45:  # wood creak under weight
                n = int(0.35 * SR); t = tt(n)
                fcr = 180 + 40 * np.sin(2 * np.pi * 3 * t) + 60 * t
                cr = bp(np.sign(np.sin(2 * np.pi * np.cumsum(fcr) / SR)) * noise(n) * 0.3 + np.sin(2 * np.pi * np.cumsum(fcr) / SR), 150, 900) * np.sin(np.pi * t / 0.35)
                add(sfx, tg + 0.05, cr, 0.04, -0.2)
        # servo whine at swing start
        if fr[i - 1] < 0.1 <= fr[i]:
            n = int(0.42 * SR); t = tt(n)
            f = 900 + 600 * smoothstep(t / 0.42)
            ph = 2 * np.pi * np.cumsum(f) / SR
            sv = (np.sin(ph) + 0.4 * np.sin(2 * ph) + 0.2 * np.sin(3.01 * ph)) * np.sin(np.pi * t / 0.42) ** 1.5
            add(sfx, t_start + tl[i], sv, 0.022, -0.15)
def kf_py(t, keys):
    ts = [k[0] for k in keys]; vs = [k[1] for k in keys]
    if t <= ts[0]: return vs[0]
    for i in range(1, len(keys)):
        if t <= ts[i]:
            u = (t - ts[i - 1]) / (ts[i] - ts[i - 1]); e = 4 * u ** 3 if u < 0.5 else 1 - (-2 * u + 2) ** 3 / 2
            if len(keys[i]) > 2 and keys[i][2] == 'lin': e = u
            if len(keys[i]) > 2 and keys[i][2] == 'out': e = 1 - (1 - u) ** 3
            return vs[i - 1] + (vs[i] - vs[i - 1]) * e
    return vs[-1]
robot_steps(T['stairs1'], lambda t: 3.6 + t / 0.74, 5.0, 's10')
robot_steps(T['stairs2'], lambda t: 19.0 + kf_py(t, [(0, 0), (3.6, 5.6, 'lin'), (4.6, 6.4, 'out')]), 4.5, 's10b')
# tech footsteps (lighter)
tl = np.arange(0, 5.0, 1 / 400); s = np.array([kf_py(x, [(0, 10.2), (1.4, 12.0), (2.9, 12.0), (4.3, 14.0), (5.0, 14.6)]) for x in tl])
for i in range(1, len(tl)):
    if np.floor(s[i] - 0.9) > np.floor(s[i - 1] - 0.9):
        add(sfx, T['stairs1'] + tl[i], S(knock(300, 1400, 0.07, 1.0), thump(110, 0.08, 0.2) * 0.4), 0.14, 0.2)
# robot acknowledgement: soft two-note chirp + head servo
add(sfx, T['stairs2'] + 3.05, beep(1200, 0.25) * 0.5, 0.03, -0.1)
add(sfx, T['stairs2'] + 3.32, beep(1568, 0.09), 0.035, -0.1); add(sfx, T['stairs2'] + 3.42, beep(2093, 0.12), 0.035, -0.1)
# bed rattle on steps (metal clinks)
for k in range(8):
    add(sfx, T['stairs1'] + 0.3 + k * 0.6 + rng.random() * 0.2, knock(2500, 7000, 0.03, 0.4), 0.04, -0.1)

# ---------- bedroom ----------
s0 = T['bed']
add(sfx, s0 + 1.5, bp(noise(int(1.0 * SR)), 1500, 6000) * np.sin(np.pi * tt(int(1.0 * SR)) / 1.0) ** 2, 0.008, 0.0)  # cloth
# velcro strap
n = int(0.28 * SR); t = tt(n)
vel = bp(noise(n), 1500, 7000) * (np.abs(np.sin(2 * np.pi * 70 * t)) > 0.6) * np.sin(np.pi * t / 0.28)
add(sfx, T['fit'] + 1.05, vel, 0.07, -0.2)
# CPAP: motor whirr start + breathing airflow hiss
c0 = T['fit'] + 1.85
n = int((60 - c0) * SR); t = tt(n)
start = smoothstep(t / 0.5)
breath = 0.55 + 0.45 * np.sin((t) * 3.2 - 0.3)  # S12 rhythm
breath2 = 0.55 + 0.45 * np.sin((t + c0 - T['smile']) * 2.4)
br = np.where(t + c0 < T['smile'], breath, breath2)
hiss = bp(noise(n), 900, 6000) * 0.11 * br + lp(noise(n), 400) * 0.03
motor = np.sin(2 * np.pi * 118 * t) * 0.004 + np.sin(2 * np.pi * 236 * t) * 0.002
cg = np.interp(t + c0, [c0, T['nod'], T['nod'] + 0.01, T['end'], T['end'] + 0.6], [1, 1, 0.45, 0.45, 0.0])
add(sfx, c0, (hiss + motor) * start * cg, 1.0, 0.1)
add(sfx, c0 - 0.05, whoosh(0.5, 300, 3000, 0.3), 0.03, 0.1)
# her soft exhale before the smile, his small breath-laugh at the nod
add(sfx, T['smile'] + 1.3, lp(bp(noise(int(0.7 * SR)), 300, 2000), 1500) * np.sin(np.pi * tt(int(0.7 * SR)) / 0.7) ** 2, 0.012, 0.0)
add(sfx, T['nod'] + 0.85, lp(bp(noise(int(0.45 * SR)), 250, 1600), 1200) * np.sin(np.pi * tt(int(0.45 * SR)) / 0.45) ** 2, 0.01, -0.1)
# wind chime at dusk
for k, m in enumerate([86, 90, 93, 98, 95]):
    add(sfx, 56.6 + k * 0.45 + rng.random() * 0.1, bell(m, 0.06, 2.5), 1.0, 0.6 - k * 0.2)

# room reverb for bedroom sfx
def sec_mask(a, b, n, fade=0.05):
    t = tt(n); return np.clip(np.minimum((t - a) / fade, (b - t) / fade), 0, 1)
sfx = reverb(sfx, 1.2, 0.15, damp=6000)

# ======================================================================================
# MIX
# ======================================================================================
mix = music * 0.3 + sfx * 1.3 + amb * 1.3
if os.environ.get('STEMS'):
    shots = list(T.items()) + [('fin', 60.0)]
    def db(x): return 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)
    for i in range(len(shots) - 1):
        a, b = int(shots[i][1] * SR), int(shots[i + 1][1] * SR)
        print(f"{shots[i][0]:9s} music {db(music[a:b] * 0.3):6.1f}  sfx {db(sfx[a:b] * 1.3):6.1f}  amb {db(amb[a:b] * 1.3):6.1f}  total {db(mix[a:b]):6.1f}")
# fades
g = env_curve([(0, 0), (0.6, 1), (59.3, 1), (60, 0)], N)
mix *= g[:, None]
# gentle glue: soft-knee limiter
peak = np.max(np.abs(mix))
mix = mix / (peak + 1e-9) * 1.25
mix = np.tanh(mix * 1.1) / np.tanh(1.1)
mix *= 0.89
rms = np.sqrt(np.mean(mix ** 2))
print('peak', np.max(np.abs(mix)), 'rms dBFS', 20 * np.log10(rms + 1e-9))
wavfile.write(OUT, SR, (mix * 32767).astype(np.int16))
print('wrote', OUT)

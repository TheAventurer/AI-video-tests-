#!/usr/bin/env python3
"""Original score + sound design for the Island Three flythrough. Writes audio/mix.wav (48k stereo, 60s)."""
import numpy as np
from scipy import signal
from scipy.io import wavfile
import os

SR = 48000; DUR = 60.0; N = int(SR * DUR)
rng = np.random.default_rng(11)
OUT = os.path.join(os.path.dirname(__file__), 'mix.wav')

def tt(n): return np.arange(n) / SR
def bp(x, lo, hi, o=2): return signal.sosfilt(signal.butter(o, [lo, hi], 'bandpass', fs=SR, output='sos'), x)
def lp(x, f, o=2): return signal.sosfilt(signal.butter(o, f, 'lowpass', fs=SR, output='sos'), x)
def hp(x, f, o=2): return signal.sosfilt(signal.butter(o, f, 'highpass', fs=SR, output='sos'), x)
def noise(n): return rng.standard_normal(n)
def pink(n):
    X = np.fft.rfft(noise(n)); f = np.fft.rfftfreq(n, 1 / SR); f[0] = 1
    y = np.fft.irfft(X / np.sqrt(f), n); return y / (np.std(y) + 1e-9)
def brown(n): y = np.cumsum(noise(n)); y = hp(y, 20); return y / (np.std(y) + 1e-9)
def sm(x): x = np.clip(x, 0, 1); return x * x * (3 - 2 * x)
def env(points, n=N): return np.interp(tt(n), [p[0] for p in points], [p[1] for p in points])
def mtof(m): return 440.0 * 2 ** ((m - 69) / 12)
def S(*xs):
    n = max(len(x) for x in xs); o = np.zeros(n)
    for x in xs: o[:len(x)] += x
    return o
music = np.zeros((N, 2)); sfx = np.zeros((N, 2)); amb = np.zeros((N, 2))
def add(buf, start, sig, gain=1.0, pan=0.0):
    i0 = int(start * SR)
    if i0 >= N: return
    if sig.ndim == 1:
        l = np.cos((pan + 1) * np.pi / 4); r = np.sin((pan + 1) * np.pi / 4)
        sig = np.stack([sig * l * 1.414, sig * r * 1.414], 1)
    if i0 < 0: sig = sig[-i0:]; i0 = 0
    n = min(len(sig), N - i0); buf[i0:i0 + n] += sig[:n] * gain

# ================= MUSIC (E major / Lydian colour, 100 bpm) =================
BEAT = 0.6
E9 = [28, 40, 52, 56, 59, 63, 66]; CSM9 = [25, 37, 49, 52, 56, 59, 63]; A_L = [21, 33, 45, 49, 52, 56, 63]; B6S = [23, 35, 47, 52, 54, 56, 61]; GSM = [20, 32, 44, 47, 51, 54, 59]; FSM11 = [30, 42, 49, 54, 57, 59, 64]
chords = [(0.0, E9), (4.8, A_L), (9.6, CSM9), (11.0, A_L), (13.8, E9), (16.2, CSM9), (18.6, A_L), (21.0, B6S), (23.4, E9), (25.8, GSM), (28.2, A_L), (30.6, B6S), (33.0, E9), (35.4, CSM9), (37.8, A_L), (40.2, FSM11), (42.6, A_L), (45.0, E9), (47.4, CSM9), (49.8, A_L), (52.2, B6S), (55.0, E9), (61.0, E9)]
def chord_at(t):
    c = chords[0][1]
    for t0, ch in chords:
        if t0 <= t: c = ch
    return c
def pad(m, dur, att=2.0, rel=2.5, bright=4.0):
    n = int((dur + rel) * SR); t = tt(n); f = mtof(m); s = np.zeros(n)
    for d in (-0.07, 0.0, 0.06):
        ph = 2 * np.pi * f * 2 ** (d / 12) * t + rng.random() * 6
        s += 0.55 * (2 * ((ph / (2 * np.pi)) % 1) - 1) + 0.45 * np.sin(ph)
    s = lp(s, min(4000, f * bright))
    e = np.minimum(1, t / att) * np.where(t < dur, 1, np.exp(-(t - dur) / (rel / 3)))
    return s * e / 3
def choir(m, dur, att=1.2, rel=2.0):
    # formant-filtered saw cluster ("aah")
    n = int((dur + rel) * SR); t = tt(n); f = mtof(m); s = np.zeros(n)
    for d in (-0.1, -0.03, 0.04, 0.11):
        vib = 1 + 0.004 * np.sin(2 * np.pi * (5 + rng.random()) * t + rng.random() * 6)
        ph = 2 * np.pi * np.cumsum(f * 2 ** (d / 12) * vib) / SR
        s += 2 * ((ph / (2 * np.pi)) % 1) - 1
    s = bp(s, 600, 1300) * 1.0 + bp(s, 250, 900) * 0.8 + bp(s, 2300, 3200) * 0.25
    e = np.minimum(1, t / att) * np.where(t < dur, 1, np.exp(-(t - dur) / (rel / 3)))
    return s * e / 4
def bell(m, v=0.3, dur=3.5):
    f = mtof(m); n = int(dur * SR); t = tt(n)
    s = sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t / d) for r, a, d in [(1, 1, 1.8), (2.0, 0.35, 1.0), (3.01, 0.2, 0.5), (5.4, 0.1, 0.25)])
    return s * np.minimum(1, t / 0.003) * v
def pluck(m, v=0.3, dur=0.6):
    f = mtof(m); n = int(dur * SR); t = tt(n)
    s = (np.sin(2 * np.pi * f * t) + 0.5 * np.sin(4 * np.pi * f * t) + 0.25 * np.sin(6 * np.pi * f * t)) * np.exp(-t / 0.14)
    return lp(s, 3500) * np.minimum(1, t / 0.002) * v
def kick(v=1.0):
    n = int(0.35 * SR); t = tt(n); f = 50 + 70 * np.exp(-t / 0.04)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.12) * v

pad_g = env([(0, 0), (1.5, 0.35), (9, 0.4), (11.0, 0.55), (12.0, 0.75), (14, 0.55), (31, 0.6), (40, 0.5), (47, 0.55), (55, 0.75), (58, 0.7), (60, 0)])
for i in range(len(chords) - 1):
    t0, ch = chords[i]; t1 = chords[i + 1][0]
    if t0 >= DUR: break
    d = t1 - t0
    n = int((d + 1.2) * SR); t = tt(n); f = mtof(ch[0] + 12)
    bass = (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)) * np.minimum(1, t / 0.5) * np.where(t < d, 1, np.exp(-(t - d) / 0.4))
    add(music, t0, bass, 0.18 * (0.4 if t0 < 11 else 1))
    for j, m in enumerate(ch[1:]): add(music, t0, pad(m, d), 0.06, pan=(j - 3) * 0.22)
music *= pad_g[:, None]
# choir swells: reveal and finale
for t0, d, ch, g in [(10.9, 3.6, A_L, 0.10), (14.3, 2.5, E9, 0.06), (54.8, 5.2, E9, 0.11)]:
    for j, m in enumerate(ch[2:]): add(music, t0, choir(m + 12 if m < 60 else m, d), g, pan=(j - 2) * 0.25)
# celesta arpeggios: sparse in space, flowing inside
pattern = [0, 2, 4, 1, 3, 5, 2, 4]
t = 1.8; i = 0
while t < 58.5:
    ch = chord_at(t); tones = sorted(set([m + 24 if m < 52 else m + 12 for m in ch[2:]]))
    m = tones[pattern[i % 8] % len(tones)]
    step = BEAT * (2 if t < 11 else 1 if t < 14 else 0.5 if t < 40 else 1 if t < 47 else 0.5)
    v = (0.16 if t < 11 else 0.12) * (0.8 + 0.4 * rng.random())
    add(music, t, bell(m, v, 3.0), 1.0, pan=np.sin(i * 0.7) * 0.5)
    t += step; i += 1
# rhythmic plucks + soft kicks during the flight sections
t = 14.0
while t < 55.0:
    if not (40.2 <= t < 47.4):
        ch = chord_at(t); add(music, t, pluck(ch[2] + 12, 0.12), 1.0, -0.3); add(music, t + BEAT / 2, pluck(ch[4] + 12, 0.08), 1.0, 0.3)
        b = round((t - 14.0) / BEAT)
        if t >= 21 and b % 2 == 0: add(music, t, kick(0.35 if t < 31 else 0.45), 1.0)
    t += BEAT
# final bloom
for k, m in enumerate([76, 80, 83, 87, 88]): add(music, 55.0 + k * 0.22, bell(m, 0.14, 4.5), 1.0, -0.4 + k * 0.2)
def reverb(x, secs=3.0, mix=0.35, damp=5000):
    n = int(secs * SR); t = tt(n)
    irs = []
    for _ in range(2):
        ir = lp(noise(n) * np.exp(-t / (secs / 6)), damp); ir[:int(0.02 * SR)] = 0; irs.append(ir / np.sqrt(np.sum(ir ** 2)))
    w = np.stack([signal.fftconvolve(x[:, 0], irs[0])[:len(x)], signal.fftconvolve(x[:, 1], irs[1])[:len(x)]], 1)
    return x * (1 - mix) + w * mix * 1.6
music = reverb(music, 3.4, 0.4)

# ================= AMBIENCE =================
# space: deep sub drone + cockpit fan hum
n = int(11.5 * SR); t = tt(n)
drone = lp(brown(n), 90) * 0.6 + np.sin(2 * np.pi * 41 * t) * 0.15
fan = bp(pink(n), 200, 900) * 0.2 + np.sin(2 * np.pi * 120 * t) * 0.03 + np.sin(2 * np.pi * 360 * t) * 0.01
add(amb, 0, (drone + fan) * np.minimum(1, t / 1.5) * np.minimum(1, (11.5 - t) / 0.8), 0.09)
# atmosphere wind (inside), louder in 3rd person
wind = np.stack([bp(pink(N), 150, 2500), bp(pink(N), 150, 2500)], 1) * (0.7 + 0.3 * np.sin(2 * np.pi * tt(N) / 7))[:, None]
amb += wind * env([(0, 0), (10.6, 0), (11.2, 0.12), (13.8, 0.08), (15.5, 0.14), (40, 0.12), (47, 0.1), (55, 0.12), (60, 0.0)])[:, None]
# birds + river in the green zones
def bird(t0, pan, f0=3000):
    for k in range(int(2 + rng.random() * 4)):
        d = 0.06 + rng.random() * 0.1; n = int(d * SR); t = tt(n)
        f = f0 * (1 + 0.4 * np.sin(np.pi * t / d * (1 + rng.random()))) * (0.8 + 0.4 * rng.random())
        s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / d) ** 2
        add(amb, t0 + k * (d + 0.03 + rng.random() * 0.05), s, 0.025, pan)
for tb in np.arange(40.5, 59.5, 0.55): bird(tb + rng.random() * 0.4, rng.uniform(-0.8, 0.8), 2500 + rng.random() * 2500)
river = bp(noise(N), 800, 6000) * np.abs(lp(noise(N), 30)) * 2
amb += np.stack([river, np.roll(river, 2000)], 1) * env([(40, 0), (41, 0.025), (47, 0.02), (48, 0.0), (55, 0), (57, 0.015), (60, 0)])[:, None]

# ================= SFX =================
def beep(f, d=0.1):
    n = int(d * SR); t = tt(n); return (np.sin(2 * np.pi * f * t) + 0.2 * np.sin(4 * np.pi * f * t)) * np.minimum(1, t / 0.004) * np.exp(-t / (d / 2.5))
def whoosh(d=0.5, lo=200, hi=4000, peak=0.5, w=0.18):
    n = int(d * SR); t = tt(n) / d; return bp(noise(n), lo, hi) * np.exp(-((t - peak) / w) ** 2)
def clang(f=180, d=1.6):
    n = int(d * SR); t = tt(n)
    s = sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t / dd) for r, a, dd in [(1, 1, 0.8), (2.32, 0.6, 0.5), (3.71, 0.4, 0.3), (5.1, 0.25, 0.2)])
    return s + bp(noise(n), 1500, 6000) * np.exp(-t / 0.01) * 0.5
# HUD beeps & comms chirps
for tb in [1.6, 2.0, 4.4, 6.2, 8.0]: add(sfx, tb, beep(1760, 0.08), 0.05, -0.2)
for k in range(10): add(sfx, 8.3 + k * (0.18 - k * 0.012), beep(2093, 0.05), 0.05, 0.0)  # proximity beeps accelerate
def chirp(t0):
    n = int(0.25 * SR); t = tt(n); f = 900 + 1400 * t / 0.25
    add(sfx, t0, bp(np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.3 + noise(n) * 0.2, 500, 3500) * np.sin(np.pi * t / 0.25), 0.04, 0.3)
for tc in [2.6, 2.9, 6.8]: chirp(tc)
# spin-match: RCS puffs + rising lock tone
for tr in np.arange(5.0, 8.6, 0.42): add(sfx, tr + rng.random() * 0.1, whoosh(0.25, 800, 7000, 0.2, 0.12), 0.06, rng.uniform(-0.7, 0.7))
n = int(3.8 * SR); t = tt(n); f = 300 + 300 * sm(t / 3.6)
add(sfx, 5.0, np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.5 * np.minimum(1, t / 0.3) * np.minimum(1, (3.8 - t) / 0.3), 0.02, 0)
add(sfx, 8.6, beep(1318, 0.15), 0.05); add(sfx, 8.75, beep(1760, 0.25), 0.05)
# hub entry: collar clunk, then light rings strobing past
add(sfx, 9.0, S(clang(90, 1.2) * 0.6, lp(brown(int(0.6 * SR)), 200) * np.exp(-tt(int(0.6 * SR)) / 0.15)), 0.12)
tr = 9.1
while tr < 11.1:
    add(sfx, tr, whoosh(0.18, 600, 6000, 0.5, 0.15), 0.05, rng.uniform(-0.3, 0.3)); tr += 0.11 + 0.04 * (tr - 9.1) / 2
# airlock / atmosphere roar + reveal
n = int(2.4 * SR); t = tt(n)
roar = lp(brown(n), 600) * 0.8 + bp(noise(n), 300, 3000) * 0.4
add(sfx, 10.4, roar * np.sin(np.pi * np.clip(t / 2.4, 0, 1)) ** 1.5, 0.18)
add(sfx, 10.55, whoosh(1.2, 100, 2000, 0.35, 0.25), 0.25)
# ship engine (3rd person): turbine whine + jet noise, level follows camera distance
n = int(46.5 * SR); t = tt(n) + 13.5
lvl = np.interp(t, [13.5, 15.0, 16, 17.6, 20, 21.8, 31, 35, 37, 41, 46, 47.5, 55, 57.5, 60], [0.15, 0.6, 0.9, 0.6, 0.55, 0.85, 0.85, 0.65, 0.8, 0.9, 0.9, 0.7, 0.7, 0.45, 0.25])
ph = 2 * np.pi * np.cumsum(1350 + 120 * np.sin(2 * np.pi * 0.2 * t) + 60 * lvl) / SR
whine = (np.sin(ph) + 0.4 * np.sin(2.02 * ph)) * 0.05
jet = bp(noise(n), 120, 5000) * 0.6 + lp(brown(n), 160) * 0.5
eng = (whine + jet) * lvl
add(sfx, 13.5, np.stack([eng, np.roll(eng, 600)], 1), 0.22)
# industry: distant clangs, steam hisses, furnace rumble
for tc in [16.4, 17.5, 18.9, 20.2, 21.6, 23.0]: add(sfx, tc, lp(clang(120 + rng.random() * 120, 2.0), 3000), 0.05, rng.uniform(-0.8, 0.8))
for th in [17.0, 19.3, 22.1]: add(sfx, th, bp(noise(int(1.2 * SR)), 2000, 9000) * np.sin(np.pi * tt(int(1.2 * SR)) / 1.2), 0.03, rng.uniform(-0.6, 0.6))
n = int(9 * SR); t = tt(n); add(sfx, 15.5, lp(brown(n), 120) * np.sin(np.pi * t / 9), 0.12)
# logistics: freight maglev pass-bys, drone swarms
for tp in [23.2, 26.0, 28.6]:
    n = int(2.0 * SR); t = tt(n); f = 160 * (1.08 - 0.16 * sm(t / 2.0))
    s = (np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.5 * np.sin(4 * np.pi * np.cumsum(f) / SR)) * np.exp(-((t - 1.0) / 0.45) ** 2) + bp(noise(n), 200, 2000) * np.exp(-((t - 1.0) / 0.4) ** 2) * 0.6
    add(sfx, tp, s, 0.1, rng.uniform(-0.5, 0.5))
n = int(8 * SR); t = tt(n); swarm = sum(np.sin(2 * np.pi * (380 + 17 * k) * t + k) for k in range(6)) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.7 * t))
add(sfx, 23.0, bp(swarm, 300, 3000) * np.sin(np.pi * t / 8), 0.012, 0.3)
# city: flying-car fly-bys, the arch whoosh, soft city bed
for tf in [31.6, 32.8, 34.0, 36.3, 37.4, 38.6, 39.5]: add(sfx, tf, whoosh(0.9, 300, 6000, 0.5, 0.15), 0.08, rng.uniform(-0.9, 0.9))
add(sfx, 34.5, whoosh(1.4, 150, 5000, 0.5, 0.2), 0.2, 0.0)
n = int(9 * SR); t = tt(n); add(sfx, 31.0, bp(pink(n), 200, 1500) * np.sin(np.pi * t / 9), 0.04)
# maglev pacing: smooth harmonic hum + approach whoosh
n = int(9 * SR); t = tt(n)
hum = (np.sin(2 * np.pi * 110 * t) + 0.6 * np.sin(2 * np.pi * 220 * t) + 0.3 * np.sin(2 * np.pi * 330 * t + 1)) * (0.8 + 0.2 * np.sin(2 * np.pi * 3 * t))
add(sfx, 47.0, hum * np.minimum(1, t / 1.5) * np.minimum(1, (9 - t) / 1.5), 0.025, -0.4)
add(sfx, 47.2, whoosh(1.6, 150, 4000, 0.45, 0.2), 0.15, -0.5)
sfx = reverb(sfx, 1.6, 0.18, 7000)

# ================= MIX =================
mix = music * 0.5 + sfx * 1.0 + amb * 1.0
if os.environ.get('STEMS'):
    secs = [0, 9, 11, 14, 21, 31, 40, 47, 55, 60]
    def db(x): return 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)
    for a, b in zip(secs[:-1], secs[1:]):
        i0, i1 = int(a * SR), int(b * SR); print(f"{a:4.0f}-{b:<4.0f} music {db(music[i0:i1] * 0.5):6.1f} sfx {db(sfx[i0:i1]):6.1f} amb {db(amb[i0:i1]):6.1f} total {db(mix[i0:i1]):6.1f}")
mix *= env([(0, 0), (0.8, 1), (59.0, 1), (60, 0)])[:, None]
mix = mix / (np.max(np.abs(mix)) + 1e-9) * 1.25
mix = np.tanh(mix * 1.1) / np.tanh(1.1) * 0.89
print('peak', np.max(np.abs(mix)), 'rms dBFS', 20 * np.log10(np.sqrt(np.mean(mix ** 2)) + 1e-9))
wavfile.write(OUT, SR, (mix * 32767).astype(np.int16)); print('wrote', OUT)

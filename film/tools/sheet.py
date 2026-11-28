#!/usr/bin/env python3
# contact sheet: sheet.py out.png cols width img1 img2 ...
import sys
from PIL import Image, ImageDraw
out, cols, w = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
files = sys.argv[4:]
ims = [Image.open(f).convert('RGB') for f in files]
h = int(w * ims[0].height / ims[0].width)
rows = (len(ims) + cols - 1) // cols
sheet = Image.new('RGB', (cols * w + (cols + 1) * 6, rows * (h + 22) + 6), (40, 40, 44))
d = ImageDraw.Draw(sheet)
for i, (im, f) in enumerate(zip(ims, files)):
    x = 6 + (i % cols) * (w + 6); y = 6 + (i // cols) * (h + 22)
    sheet.paste(im.resize((w, h), Image.LANCZOS), (x, y + 16))
    d.text((x, y + 2), f.split('/')[-1], fill=(220, 220, 220))
sheet.save(out)

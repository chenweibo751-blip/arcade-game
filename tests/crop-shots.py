#!/usr/bin/env python3
"""Crop the NOVA RUSH v3 screenshots to exactly 1280x800.

tests/shots.mjs captures the #game element, which comes out 1284x804
because the canvas carries a 2px border (1280+4 x 800+4). This crops the
2px border off every side, leaving exactly the 1280x800 canvas bitmap,
and asserts the result. Run: python3 tests/crop-shots.py
"""
import sys
from pathlib import Path
from PIL import Image

SHOTS_DIR = Path(__file__).resolve().parent.parent / "screenshots"
FILES = ["1-cover.jpg", "2-hangar.jpg", "3-contracts.jpg", "4-end.jpg"]

ok = True
for name in FILES:
    p = SHOTS_DIR / name
    im = Image.open(p)
    if im.size != (1284, 804):
        print(f"{name}: unexpected input size {im.size}, expected (1284, 804)")
        ok = False
        continue
    # Strip the 2px border on every side: (left, upper, right, lower).
    im.crop((2, 2, 1282, 802)).save(p, "JPEG", quality=88)
    out = Image.open(p)
    print(f"{name}: {out.size[0]}x{out.size[1]}")
    if out.size != (1280, 800):
        print(f"{name}: FAILED — not 1280x800")
        ok = False
print("CROP OK" if ok else "CROP FAILED")
sys.exit(0 if ok else 1)

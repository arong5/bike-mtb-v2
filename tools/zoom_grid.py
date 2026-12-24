"""Zoomed, finely gridded crops so frame landmarks can be read to a couple of pixels."""

from __future__ import annotations

import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
REF = ROOT / "reference" / "bike-reference.png"
MEAS = json.loads((ROOT / "intake" / "reference-measure.json").read_text(encoding="utf-8"))

Z = 2
TILES = {
    "t1-front-end": (740, 0, 1000, 300),
    "t2-headtube": (700, 60, 900, 300),
    "t3-seat": (320, 0, 620, 280),
    "t4-bb": (420, 360, 700, 560),
    "t5-rear-hub": (150, 330, 380, 560),
    "t6-front-hub": (860, 330, 1090, 560),
    "t7-rear-drop": (300, 380, 560, 540),
}


def main() -> int:
    src = Image.open(REF).convert("RGB")
    try:
        font = ImageFont.truetype("C:/Windows/Fonts/consola.ttf", 12)
    except OSError:
        font = ImageFont.load_default()
    out = ROOT / "intake" / "zoom"
    out.mkdir(parents=True, exist_ok=True)
    for name, (x0, y0, x1, y1) in TILES.items():
        crop = src.crop((x0, y0, x1, y1)).resize(((x1 - x0) * Z, (y1 - y0) * Z), Image.LANCZOS)
        d = ImageDraw.Draw(crop)
        for x in range(x0 - x0 % 10, x1 + 1, 10):
            px = (x - x0) * Z
            major = x % 50 == 0
            d.line([(px, 0), (px, crop.height)], fill=(255, 80, 80) if major else (255, 205, 205))
            if major:
                d.text((px + 1, 1), str(x), fill=(190, 0, 0), font=font)
        for y in range(y0 - y0 % 10, y1 + 1, 10):
            py = (y - y0) * Z
            major = y % 50 == 0
            d.line([(0, py), (crop.width, py)], fill=(70, 70, 255) if major else (205, 205, 255))
            if major:
                d.text((1, py + 1), str(y), fill=(0, 0, 190), font=font)
        crop.save(out / f"{name}.png")
        print(name, crop.size)
    print("world mapping:", MEAS["imageToWorld"])
    return 0


if __name__ == "__main__":
    sys.exit(main())

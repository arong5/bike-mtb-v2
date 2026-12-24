"""Rectify the phone screenshot and measure the bike's side-view geometry.

Everything here is deterministic measurement, not guesswork: the two tire outer
edges are fitted as circles, which fixes the pixel->millimetre scale and the
ground line. The frame landmarks are then read off a labelled grid overlay.
"""

from __future__ import annotations

import json
import math
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont


ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "reference" / "source-screenshot.jpg"
OUT_IMG = ROOT / "reference" / "bike-reference.png"
OUT_JSON = ROOT / "intake" / "reference-measure.json"

# 29 x 2.25" outer diameter = 622 mm rim + 2 x 57.15 mm tyre.
WHEEL_OUTER_MM = 622.0 + 2 * 57.15


def luma(arr: np.ndarray) -> np.ndarray:
    return arr[..., 0] * 0.299 + arr[..., 1] * 0.587 + arr[..., 2] * 0.114


def content_band(gray: np.ndarray, dark_max: int = 60) -> tuple[int, int]:
    """Rows that are not the phone's black UI chrome."""
    row_mean = gray.mean(axis=1)
    bright = np.where(row_mean > 200)[0]
    return int(bright.min()), int(bright.max())


def bike_bbox(gray: np.ndarray, y0: int, y1: int) -> tuple[int, int, int, int]:
    band = gray[y0 : y1 + 1]
    ink = band < 235
    # drop the caption block at the bottom of the white page
    rows = np.where(ink.any(axis=1))[0]
    cols = np.where(ink.any(axis=0))[0]
    return int(cols.min()), int(rows.min()) + y0, int(cols.max()) + 1, int(rows.max()) + y0 + 1


def fit_circle(points: np.ndarray) -> tuple[float, float, float]:
    """Kasa algebraic circle fit."""
    x, y = points[:, 0], points[:, 1]
    a = np.c_[2 * x, 2 * y, np.ones(len(x))]
    b = x * x + y * y
    sol, *_ = np.linalg.lstsq(a, b, rcond=None)
    cx, cy = sol[0], sol[1]
    r = math.sqrt(sol[2] + cx * cx + cy * cy)
    return float(cx), float(cy), float(r)


def radial_edge(mask: np.ndarray, cx: float, cy: float, rmax: float, angles: np.ndarray) -> np.ndarray:
    """Outermost dark pixel along each ray, returned as (x, y) points."""
    step = 0.5
    offsets = np.arange(3.0, rmax, step)
    out = []
    h, w = mask.shape
    for t in angles:
        dx, dy = math.cos(t), math.sin(t)
        px = np.clip((cx + dx * offsets).astype(int), 0, w - 1)
        py = np.clip((cy + dy * offsets).astype(int), 0, h - 1)
        hit = np.where(mask[py, px])[0]
        if len(hit):
            k = hit[-1]
            out.append((cx + dx * offsets[k], cy + dy * offsets[k]))
    return np.asarray(out, dtype=float)


def trimmed_circle(points: np.ndarray, tol: float = 0.012, rounds: int = 8):
    """Fit a circle while discarding points that belong to some other structure.

    The frame, fork and shadow all intrude on the wheel's outer profile, so a plain
    fit is pulled outward. Trimming to the dominant radius is what makes the wheel
    measurement trustworthy.
    """
    keep = np.ones(len(points), dtype=bool)
    cx = cy = r = 0.0
    for _ in range(rounds):
        cx, cy, r = fit_circle(points[keep])
        dist = np.hypot(points[:, 0] - cx, points[:, 1] - cy)
        new_keep = np.abs(dist - r) <= tol * r
        if new_keep.sum() < 12:
            break
        if np.array_equal(new_keep, keep):
            break
        keep = new_keep
    cx, cy, r = fit_circle(points[keep])
    return cx, cy, r, keep


def wheel_circle(mask: np.ndarray, x_lo: int, x_hi: int) -> dict:
    sub = mask.copy()
    sub[:, :x_lo] = False
    sub[:, x_hi:] = False
    ys, xs = np.where(sub)
    if len(xs) < 100:
        raise SystemExit(f"no dark pixels in wheel window {x_lo}:{x_hi}")

    # Seed on the lower arc only: below each hub there is nothing but tyre and
    # shadow, so the seed circle is not pulled by the frame.
    cx0, cy0 = float(xs.mean()), float(ys.mean())
    rmax0 = float(np.hypot(xs - cx0, ys - cy0).max())
    lower = np.linspace(math.radians(20), math.radians(160), 360)
    seed_pts = radial_edge(sub, cx0, cy0, rmax0 * 0.85, lower)
    sx, sy, sr, _ = trimmed_circle(seed_pts, tol=0.02)

    # Grow to the full ring, bounding the ray length so distant parts cannot leak in.
    allang = np.linspace(0, 2 * math.pi, 1440, endpoint=False)
    pts = radial_edge(sub, sx, sy, sr * 1.12, allang)
    cx, cy, r, keep = trimmed_circle(pts, tol=0.012)
    resid = float(np.std(np.hypot(pts[keep, 0] - cx, pts[keep, 1] - cy) - r))
    return {
        "cx": cx,
        "cy": cy,
        "r": r,
        "edgeResidualPx": resid,
        "samples": int(keep.sum()),
        "inlierFraction": float(keep.mean()),
    }


def draw_grid(img: Image.Image, step: int = 50) -> Image.Image:
    out = img.convert("RGB").copy()
    d = ImageDraw.Draw(out)
    try:
        font = ImageFont.truetype("C:/Windows/Fonts/consola.ttf", 13)
    except OSError:
        font = ImageFont.load_default()
    w, h = out.size
    for x in range(0, w, step):
        major = (x % (step * 4) == 0)
        d.line([(x, 0), (x, h)], fill=(255, 60, 60) if major else (255, 190, 190), width=1)
        if major:
            d.text((x + 2, 2), str(x), fill=(200, 0, 0), font=font)
    for y in range(0, h, step):
        major = (y % (step * 4) == 0)
        d.line([(0, y), (w, y)], fill=(60, 60, 255) if major else (190, 190, 255), width=1)
        if major:
            d.text((2, y + 1), str(y), fill=(0, 0, 200), font=font)
    return out


def main() -> int:
    src = Image.open(SRC).convert("RGB")
    arr = np.asarray(src)
    gray = luma(arr)
    y0, y1 = content_band(gray)
    bx0, by0, bx1, by1 = bike_bbox(gray, y0, y1)

    # Tight native-resolution crop: no resampling means the circle fits below are
    # measured on real pixels rather than interpolation artefacts.
    pad = 14
    left = max(0, bx0 - pad)
    top = max(0, by0 - pad)
    right = min(src.width, bx1 + pad)
    bottom = min(src.height, by1 + pad)
    crop = src.crop((left, top, right, bottom))
    OUT_IMG.parent.mkdir(parents=True, exist_ok=True)
    crop.save(OUT_IMG)

    cgray = luma(np.asarray(crop))
    mask = cgray < 110
    # split the wheels at the widest empty column between them, not at the midpoint
    cols_ink = mask.any(axis=0)
    third = mask.shape[1] // 3
    mid_zone = np.arange(third, 2 * third)
    gaps = [i for i in mid_zone if not cols_ink[i]]
    split = int(mid_zone[len(mid_zone) // 2])
    if gaps:
        # longest contiguous gap
        runs, start = [], gaps[0]
        for a, b in zip(gaps, gaps[1:] + [None]):
            if b is None or b != a + 1:
                runs.append((start, a))
                if b is not None:
                    start = b
        runs.sort(key=lambda r: r[1] - r[0])
        split = (runs[-1][0] + runs[-1][1]) // 2
    left_w = wheel_circle(mask, 0, split)
    right_w = wheel_circle(mask, split, mask.shape[1])

    scale_px_per_mm = (left_w["r"] + right_w["r"]) / 2 / (WHEEL_OUTER_MM / 2)
    # wheels must sit on one ground line in a true side view
    tyre_bottom = (left_w["cy"] + left_w["r"] + right_w["cy"] + right_w["r"]) / 2
    wheelbase_mm = (right_w["cx"] - left_w["cx"]) / scale_px_per_mm
    axle_delta_mm = (right_w["cy"] - left_w["cy"]) / scale_px_per_mm

    crop_with_grid = draw_grid(crop, 50)
    crop_with_grid.save(ROOT / "reference" / "bike-reference-grid.png")

    # visual proof of the fits, so a bad circle cannot slip into the numbers unnoticed
    fit_img = crop.convert("RGB").copy()
    fd = ImageDraw.Draw(fit_img)
    for w, colour in ((left_w, (255, 40, 40)), (right_w, (40, 90, 255))):
        fd.ellipse(
            [w["cx"] - w["r"], w["cy"] - w["r"], w["cx"] + w["r"], w["cy"] + w["r"]],
            outline=colour,
            width=2,
        )
        fd.line([(w["cx"] - 12, w["cy"]), (w["cx"] + 12, w["cy"])], fill=colour, width=1)
        fd.line([(w["cx"], w["cy"] - 12), (w["cx"], w["cy"] + 12)], fill=colour, width=1)
    fd.line([(0, tyre_bottom), (fit_img.width, tyre_bottom)], fill=(0, 160, 0), width=1)
    fit_img.save(ROOT / "reference" / "bike-reference-fit.png")

    report = {
        "source": str(SRC),
        "sourceSize": list(src.size),
        "contentBand": [y0, y1],
        "bikeBBox": [bx0, by0, bx1, by1],
        "crop": [left, top, right, bottom],
        "output": str(OUT_IMG),
        "wheelOuterMm": WHEEL_OUTER_MM,
        "scalePxPerMm": scale_px_per_mm,
        "leftWheel": left_w,
        "rightWheel": right_w,
        "groundY": tyre_bottom,
        "wheelbaseMm": wheelbase_mm,
        "frontAxleHigherThanRearMm": -axle_delta_mm,
        "imageToWorld": {
            "note": "world mm; z forward from rear axle, y up from the axle x-axis",
            "z_mm_from_px": "z = (px - {:.3f}) / {:.6f}".format(left_w["cx"], scale_px_per_mm),
            "y_mm_from_px": "y = ({:.3f} - py) / {:.6f}".format(left_w["cy"], scale_px_per_mm),
        },
        "rearAxleWorldMm": [0.0, 0.0],
        "frontAxleWorldMm": [(right_w["cx"] - left_w["cx"]) / scale_px_per_mm, -axle_delta_mm],
    }
    OUT_JSON.write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(json.dumps(report, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())

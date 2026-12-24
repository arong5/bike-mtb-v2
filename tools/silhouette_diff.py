"""Silhouette difference between the reference and the reference-matched render.

Red = foreground only in the reference, blue = foreground only in the render,
grey = agreement. Written as intake/silhouette-diff.png so a systematic offset
or a wrong tube thickness is visible instead of being a single number.
"""

from __future__ import annotations

import json
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent


def foreground(path: Path, thresh: int = 238) -> np.ndarray:
    img = Image.open(path).convert("L")
    a = np.asarray(img).astype(np.float32)
    return a < thresh


def main() -> int:
    ref = foreground(ROOT / "reference" / "bike-reference.png")
    ren = foreground(ROOT / "renders" / "reference-match.png")
    if ref.shape != ren.shape:
        h = min(ref.shape[0], ren.shape[0])
        w = min(ref.shape[1], ren.shape[1])
        ref, ren = ref[:h, :w], ren[:h, :w]
    inter = np.logical_and(ref, ren).sum()
    union = np.logical_or(ref, ren).sum()
    iou = inter / max(1, union)

    h, w = ref.shape
    out = np.full((h, w, 3), 255, dtype=np.uint8)
    out[np.logical_and(ref, ren)] = (170, 175, 182)
    out[np.logical_and(ref, ~ren)] = (220, 60, 60)
    out[np.logical_and(~ref, ren)] = (50, 90, 220)
    Image.fromarray(out).save(ROOT / "intake" / "silhouette-diff.png")

    # where does the disagreement concentrate? report by 6 horizontal bands
    bands = []
    for i in range(6):
        y0, y1 = int(h * i / 6), int(h * (i + 1) / 6)
        r = np.logical_and(ref[y0:y1], ~ren[y0:y1]).sum()
        b = np.logical_and(~ref[y0:y1], ren[y0:y1]).sum()
        bands.append({"band": i, "y": [y0, y1], "refOnly": int(r), "renderOnly": int(b)})

    report = {
        "iou": round(float(iou), 4),
        "referenceForegroundPx": int(ref.sum()),
        "renderForegroundPx": int(ren.sum()),
        "referenceOnlyPx": int(np.logical_and(ref, ~ren).sum()),
        "renderOnlyPx": int(np.logical_and(~ref, ren).sum()),
        "bands": bands,
        "diffImage": "intake/silhouette-diff.png",
    }
    (ROOT / "intake" / "silhouette-report.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(json.dumps(report, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

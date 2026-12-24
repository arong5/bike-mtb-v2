"""Compose the deliverable comparison sheets.

Two outputs:
  renders/comparison-side.png   reference above, reference-matched render below
  renders/comparison-detail.png four detail renders in a 2x2 grid
"""

from __future__ import annotations

from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
RENDERS = ROOT / "renders"
W, H = 1234, 680
LABEL_H = 34
BG = (247, 248, 250)
INK = (16, 20, 24)
MUTED = (110, 118, 126)


def font(size: int):
    for path in ("C:/Windows/Fonts/msyh.ttc", "C:/Windows/Fonts/msyhbd.ttc", "C:/Windows/Fonts/segoeui.ttf"):
        try:
            return ImageFont.truetype(path, size)
        except OSError:
            continue
    return ImageFont.load_default()


def content_crop(img: Image.Image, thresh: int = 246, margin: int = 26) -> Image.Image:
    """Trim the white studio surround so a tile fills its cell."""
    rgb = img.convert("RGB")
    gray = rgb.convert("L")
    mask = gray.point(lambda v: 255 if v < thresh else 0)
    box = mask.getbbox()
    if not box:
        return rgb
    x0, y0, x1, y1 = box
    x0, y0 = max(0, x0 - margin), max(0, y0 - margin)
    x1, y1 = min(rgb.width, x1 + margin), min(rgb.height, y1 + margin)
    return rgb.crop((x0, y0, x1, y1))


def fit(img: Image.Image, w: int, h: int) -> Image.Image:
    img = img.convert("RGB")
    scale = min(w / img.width, h / img.height)
    return img.resize((max(1, int(img.width * scale)), max(1, int(img.height * scale))), Image.LANCZOS)


def panel(img: Image.Image, label: str, sub: str) -> Image.Image:
    card = Image.new("RGB", (W, H + LABEL_H), (255, 255, 255))
    body = fit(img, W, H)
    card.paste(body, ((W - body.width) // 2, LABEL_H + (H - body.height) // 2))
    d = ImageDraw.Draw(card)
    d.rectangle([0, 0, W, H + LABEL_H - 1], outline=(226, 231, 235))
    d.text((16, 8), label, fill=INK, font=font(16))
    if sub:
        tw = d.textlength(label, font=font(16))
        d.text((16 + tw + 10, 10), sub, fill=MUTED, font=font(13))
    return card


def main() -> int:
    ref = Image.open(ROOT / "reference" / "bike-reference.png")
    match = Image.open(RENDERS / "reference-match.png")

    a = panel(ref, "参考照片 / Reference", "1272×2800 手机截图 · 单视图侧面")
    b = panel(match, "重建结果 / Reconstruction", "同视场正交渲染 · 1234×680")
    gap = 18
    sheet = Image.new("RGB", (W + 2 * gap, (H + LABEL_H) * 2 + gap * 3), BG)
    sheet.paste(a, (gap, gap))
    sheet.paste(b, (gap, (H + LABEL_H) + gap * 2))
    sheet.save(RENDERS / "comparison-side.png")

    tiles = [
        ("renders/final-34.png", "3/4 视角 / Three-quarter"),
        ("renders/final-drive.png", "传动特写 / Drivetrain"),
        ("renders/final-cockpit.png", "操控特写 / Cockpit"),
        ("renders/final-hub.png", "花鼓与飞轮 / Hub + cassette"),
    ]
    cols, rows = 2, 2
    tw, th = 900, 660
    detail = Image.new("RGB", (tw * cols + gap * (cols + 1), (th + LABEL_H) * rows + gap * (rows + 1)), BG)
    for i, (path, label) in enumerate(tiles):
        p = ROOT / path
        if not p.exists():
            print("missing tile:", path)
            continue
        img = content_crop(Image.open(p))
        card = Image.new("RGB", (tw, th + LABEL_H), (255, 255, 255))
        body = fit(img, tw, th)
        card.paste(body, ((tw - body.width) // 2, LABEL_H + (th - body.height) // 2))
        d = ImageDraw.Draw(card)
        d.rectangle([0, 0, tw - 1, th + LABEL_H - 1], outline=(226, 231, 235))
        d.text((14, 8), label, fill=INK, font=font(15))
        cx = gap + (i % cols) * (tw + gap)
        cy = gap + (i // cols) * (th + LABEL_H + gap)
        detail.paste(card, (cx, cy))
    detail.save(RENDERS / "comparison-detail.png")

    print("wrote", RENDERS / "comparison-side.png", sheet.size)
    print("wrote", RENDERS / "comparison-detail.png", detail.size)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

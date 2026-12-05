"""Generate MSIX tile assets for Dev Toolbench."""

from __future__ import annotations

from pathlib import Path
from PIL import Image, ImageDraw

ASSETS = Path(__file__).resolve().parent / "build" / "layout" / "Assets"


def make_icon(size: tuple[int, int], out_path: Path) -> None:
    w, h = size
    img = Image.new("RGBA", (w, h), (15, 17, 23, 255))
    draw = ImageDraw.Draw(img)
    pad = min(w, h) // 6
    draw.rounded_rectangle(
        [pad, pad, w - pad, h - pad],
        radius=max(4, min(w, h) // 8),
        fill=(37, 99, 235, 255),
    )
    img.save(out_path)


def main() -> None:
    ASSETS.mkdir(parents=True, exist_ok=True)
    for name, size in [
        ("StoreLogo.png", (50, 50)),
        ("Square44x44Logo.png", (44, 44)),
        ("Square150x150Logo.png", (150, 150)),
        ("Wide310x150Logo.png", (310, 150)),
    ]:
        make_icon(size, ASSETS / name)


if __name__ == "__main__":
    main()

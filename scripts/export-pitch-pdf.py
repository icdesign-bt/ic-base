#!/usr/bin/env python3
"""Export pitch HTML → PDF 16:9 (поскриновые скриншоты).

Usage:
  .venv-pitch/bin/python scripts/export-pitch-pdf.py              # stand-up
  .venv-pitch/bin/python scripts/export-pitch-pdf.py stand-up
  .venv-pitch/bin/python scripts/export-pitch-pdf.py update
"""

from __future__ import annotations

import subprocess
import sys
import tempfile
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CHROME = Path("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome")
W, H = 1600, 900

DECKS = {
    "stand-up": {
        "html": ROOT / "docs/pitch/БЗ-2.0-stand-up.html",
        "pdf": ROOT / "docs/pitch/БЗ-2.0-stand-up.pdf",
        "slides": 11,
    },
    "update": {
        "html": ROOT / "docs/pitch/БЗ-2.0-update.html",
        "pdf": ROOT / "docs/pitch/БЗ-2.0-update.pdf",
        "slides": 6,
    },
}


def export_deck(name: str) -> None:
    from PIL import Image
    import img2pdf

    deck = DECKS[name]
    html: Path = deck["html"]
    pdf: Path = deck["pdf"]
    slides: int = deck["slides"]

    if not CHROME.exists():
        raise SystemExit(f"Chrome not found: {CHROME}")
    if not html.exists():
        raise SystemExit(f"HTML not found: {html}")

    with tempfile.TemporaryDirectory() as tmp:
        tmp_path = Path(tmp)
        pngs: list[Path] = []
        for i in range(slides):
            out = tmp_path / f"slide-{i:02d}.png"
            url = html.resolve().as_uri() + f"?slide={i}"
            subprocess.run(
                [
                    str(CHROME),
                    "--headless=new",
                    "--disable-gpu",
                    "--hide-scrollbars",
                    "--force-device-scale-factor=1",
                    f"--window-size={W},{H}",
                    f"--screenshot={out}",
                    url,
                ],
                check=True,
                capture_output=True,
            )
            im = Image.open(out).convert("RGB")
            if im.size != (W, H):
                im = im.resize((W, H), Image.Resampling.LANCZOS)
            fixed = tmp_path / f"fixed-{i:02d}.png"
            im.save(fixed, "PNG")
            pngs.append(fixed)
            time.sleep(0.15)

        pdf.write_bytes(img2pdf.convert([str(p) for p in pngs]))
        print(f"Wrote {pdf} ({pdf.stat().st_size} bytes, {len(pngs)} pages)")


def main() -> None:
    name = (sys.argv[1] if len(sys.argv) > 1 else "stand-up").strip()
    if name not in DECKS:
        raise SystemExit(f"Unknown deck {name!r}. Choose: {', '.join(DECKS)}")
    export_deck(name)


if __name__ == "__main__":
    main()

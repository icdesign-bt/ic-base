#!/usr/bin/env python3
"""Export docs/pitch/БЗ-2.0-пре-скрининг.html → PDF 16:9 (поскриновые скриншоты)."""

from __future__ import annotations

import subprocess
import tempfile
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
HTML = ROOT / "docs/pitch/БЗ-2.0-пре-скрининг.html"
PDF = ROOT / "docs/pitch/БЗ-2.0-пре-скрининг.pdf"
CHROME = Path("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome")
W, H = 1600, 900
SLIDES = 11


def main() -> None:
    from PIL import Image
    import img2pdf

    if not CHROME.exists():
        raise SystemExit(f"Chrome not found: {CHROME}")
    if not HTML.exists():
        raise SystemExit(f"HTML not found: {HTML}")

    with tempfile.TemporaryDirectory() as tmp:
        tmp_path = Path(tmp)
        pngs: list[Path] = []
        for i in range(SLIDES):
            out = tmp_path / f"slide-{i:02d}.png"
            url = HTML.as_uri() + f"?slide={i}"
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
            # Normalize exact 1600×900
            im = Image.open(out).convert("RGB")
            if im.size != (W, H):
                im = im.resize((W, H), Image.Resampling.LANCZOS)
            fixed = tmp_path / f"fixed-{i:02d}.png"
            im.save(fixed, "PNG")
            pngs.append(fixed)
            time.sleep(0.15)

        PDF.write_bytes(img2pdf.convert([str(p) for p in pngs]))
        print(f"Wrote {PDF} ({PDF.stat().st_size} bytes, {len(pngs)} pages)")


if __name__ == "__main__":
    main()

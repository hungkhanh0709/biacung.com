"""Build contact sheets from the QA shots, and one sheet of every portrait with its weapon line.

  python3 script/kim-dung-art/qa_sheet.py
Reads .cache/kim-dung-qa/report.json (from qa_page.mjs) and docs/kim-dung/script/*.md.
"""
import json
import re
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
QA = ROOT / ".cache" / "kim-dung-qa"
IMG = ROOT / "assets" / "img" / "kim-dung"
PAPER = (243, 238, 227)


def font(size):
    for f in ["/System/Library/Fonts/Supplemental/Arial Unicode.ttf", "/Library/Fonts/Arial Unicode.ttf"]:
        if Path(f).exists():
            return ImageFont.truetype(f, size)
    return ImageFont.load_default()


def sheet(files, out, cols, tile_w, label_h=22):
    """Grid of screenshots, each labeled with its file name."""
    if not files:
        return
    ims = [Image.open(QA / f) for f in files]
    tile_h = int(ims[0].height * tile_w / ims[0].width)
    rows = (len(ims) + cols - 1) // cols
    canvas = Image.new("RGB", (cols * tile_w, rows * (tile_h + label_h)), "white")
    d = ImageDraw.Draw(canvas)
    f = font(14)
    for k, (im, name) in enumerate(zip(ims, files)):
        x, y = (k % cols) * tile_w, (k // cols) * (tile_h + label_h)
        canvas.paste(im.resize((tile_w, tile_h)), (x, y + label_h))
        d.text((x + 4, y + 3), name.split("-", 2)[-1].removesuffix(".jpg"), fill="black", font=f)
    canvas.save(out, quality=72)
    print(out)


def kits():
    """Character id -> (weapon line, drawing note) from the script files."""
    out = {}
    for md in sorted((ROOT / "docs" / "kim-dung" / "script").glob("*.md")):
        text = md.read_text(encoding="utf-8")
        for m in re.finditer(r"^## (\S+)\n(.*?)(?=^## |\Z)", text, re.S | re.M):
            body = m.group(2)
            weapon = re.search(r"^- binh khí: (.*)$", body, re.M)
            if weapon:
                out[m.group(1)] = weapon.group(1)
    return out


def portrait_sheet(out, cols=7, w=260, h=380):
    """Every portrait next to the weapon line the page promises, to catch mismatches."""
    k = kits()
    ids = [i for i in k if (IMG / f"portrait-{i}.webp").exists()]
    label_h = 64
    rows = (len(ids) + cols - 1) // cols
    canvas = Image.new("RGB", (cols * w, rows * (h + label_h)), PAPER)
    d = ImageDraw.Draw(canvas)
    f1, f2 = font(15), font(12)
    for n, cid in enumerate(ids):
        im = Image.open(IMG / f"portrait-{cid}.webp").convert("RGBA")
        im.thumbnail((w, h))
        x, y = (n % cols) * w, (n // cols) * (h + label_h)
        canvas.paste(im, (x + (w - im.width) // 2, y), im)
        d.text((x + 6, y + h + 2), cid, fill="black", font=f1)
        line, row = "", 0
        for word in ("binh khí: " + k[cid]).split():
            if d.textlength(line + " " + word, font=f2) > w - 12:
                d.text((x + 6, y + h + 22 + row * 14), line, fill=(120, 30, 20), font=f2)
                line, row = word, row + 1
            else:
                line = (line + " " + word).strip()
        d.text((x + 6, y + h + 22 + row * 14), line, fill=(120, 30, 20), font=f2)
    canvas.save(out, quality=78)
    print(out)


def main():
    report = json.loads((QA / "report.json").read_text())
    for view, r in report["views"].items():
        shots = [s["file"] for s in r.get("shots", [])]
        mobile = view.startswith("m")
        cols, w, per = (8, 240, 40) if mobile else (5, 400, 30)
        for n in range(0, len(shots), per):
            sheet(shots[n:n + per], QA / f"sheet-{view}-{n // per + 1}.jpg", cols, w)
    portrait_sheet(QA / "sheet-portraits.jpg")


def motion_strip(label, n=24, cols=8, w=200):
    """Filmstrip of one fling from qa_motion.mjs: n frames spread evenly, first to settled."""
    frames = sorted((QA / f"motion-{label}" / "frames").glob("*.jpg"))
    if not frames:
        print("no frames for", label)
        return
    pick = [frames[round(k * (len(frames) - 1) / (n - 1))] for k in range(n)]
    ims = [Image.open(f) for f in pick]
    h = int(ims[0].height * w / ims[0].width)
    rows = (len(ims) + cols - 1) // cols
    canvas = Image.new("RGB", (cols * w, rows * (h + 16)), "white")
    d = ImageDraw.Draw(canvas)
    f = font(12)
    for k, (im, path) in enumerate(zip(ims, pick)):
        x, y = (k % cols) * w, (k // cols) * (h + 16)
        canvas.paste(im.resize((w, h)), (x, y + 16))
        d.text((x + 3, y + 1), path.stem.split("-", 1)[1], fill="black", font=f)
    out = QA / f"motion-{label}" / "filmstrip.jpg"
    canvas.save(out, quality=82)
    print(out, len(frames), "frames")


if __name__ == "__main__":
    if len(sys.argv) > 2 and sys.argv[1] == "--motion":
        motion_strip(sys.argv[2])
    else:
        main()

"""Turn the raw ink paintings into the three layers the Kim Dung page loads.

  ../mflux/.venv/bin/python script/kim-dung-art/ink/compose.py [scene ...] [--sheet out.jpg]
  ../mflux/.venv/bin/python script/kim-dung-art/ink/compose.py --portraits [id ...] [--portrait-sheet out.jpg]

For each scene and aspect (l = wide, p = tall) it writes assets/img/kim-dung/<scene>-<layer>-<aspect>.webp:
  bg   the full painting, resized to the page size
  mid  a soft band of paper-colored mist (transparent), it drifts with the scroll
  fg   a low strip of foreground plants or rocks at the bottom corners; ink on white paper
       becomes ink on a transparent layer
It also writes the weapons (arm-<key>.webp) and the character portraits (portrait-<id>.webp,
transparent background, white robes kept opaque).
--sheet also saves a contact sheet of every finished scene, for review;
--portrait-sheet saves one of the portraits only, on the page paper color.
"""
import argparse
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
RAW = ROOT / ".cache" / "kim-dung-ink"
OUT = ROOT / "assets" / "img" / "kim-dung"
PAGE_PAPER = (243, 238, 227)  # #f3eee3, the page background


def cover(img, size):
    """Resize to fill size, cropping the overflow evenly (keeps the bottom, where subjects sit)."""
    w, h = size
    k = max(w / img.width, h / img.height)
    img = img.resize((round(img.width * k), round(img.height * k)), Image.LANCZOS)
    x = (img.width - w) // 2
    y = img.height - h
    return img.crop((x, y, x + w, y + h))


def paper_color(rgb):
    """Paper is the brightest common tone: average the pixels above the 80th percentile of brightness."""
    lum = rgb.mean(axis=2)
    return rgb[lum >= np.percentile(lum, 80)].mean(axis=0)


def ink_to_alpha(img):
    """Ink painted on white paper -> RGBA where blank paper is transparent."""
    rgb = np.asarray(img.convert("RGB"), dtype=np.float32)
    paper = paper_color(rgb)
    lum = rgb.mean(axis=2)
    # How much ink covers the paper: 0 on blank paper, 1 at the darkest ink.
    a = np.clip((paper.mean() - lum) / max(paper.mean() - 18.0, 1.0), 0, 1)
    # Paper texture and faint washes would show as a grey veil: drop them, then ease in.
    a = np.clip((a - 0.07) / 0.93, 0, 1) ** 0.9
    safe = np.maximum(a, 1e-3)[..., None]
    color = np.clip((rgb - paper * (1 - a[..., None])) / safe, 0, 255)
    color[a < 0.02] = 20
    # Soft edge on all four sides so a cut stroke never ends in a hard line.
    h, w = a.shape
    fade = np.minimum.outer(np.minimum(np.arange(h), np.arange(h)[::-1]), np.minimum(np.arange(w), np.arange(w)[::-1]))
    a = a * np.clip(fade / 6.0, 0, 1)
    return Image.fromarray(np.dstack([color, a * 255]).astype(np.uint8), "RGBA")


def figure_to_alpha(img, gap=10):
    """Like ink_to_alpha, but only the paper around the figure becomes transparent.

    Plain keying would also cut out a white robe, because the robe is the paper color.
    So: paper that can be reached from the picture border without crossing ink is
    background; paper enclosed by ink outlines (a white robe, a face) stays opaque.
    Gaps in an outline up to 2 * gap px wide count as closed.
    """
    import cv2  # comes with mflux

    base = np.asarray(ink_to_alpha(img), dtype=np.float32)
    rgb = np.asarray(img.convert("RGB"), dtype=np.float32)
    paper = paper_color(rgb)
    # Any stroke a little darker than the paper around it is a wall, even a faint robe
    # outline. Compare with the local paper tone, because the paper is often a bit darker
    # near the corners; very dark strokes always count.
    lum = rgb.mean(axis=2)
    local = cv2.GaussianBlur(cv2.dilate(lum, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (31, 31))), (0, 0), 15)
    ink = ((lum < local - 8) | (lum < paper.mean() - 40)).astype(np.uint8)
    to_ink = cv2.distanceTransform(1 - ink, cv2.DIST_L2, 5)
    # Open paper far from any ink; the parts of it that touch the border are background.
    free = (to_ink > gap).astype(np.uint8)
    _, labels = cv2.connectedComponents(free, connectivity=4)
    edge = np.unique(np.concatenate([labels[0], labels[-1], labels[:, 0], labels[:, -1]]))
    far = np.isin(labels, edge[edge > 0])
    # Let the background reach back up to the ink it was kept away from.
    to_far = cv2.distanceTransform((~far).astype(np.uint8), cv2.DIST_L2, 5)
    outside = (to_far <= gap + 1) & (ink == 0)
    # Shrink the kept area by 1 px and blur it, so its edge is soft and leaves no paper halo.
    keep = cv2.erode((~outside).astype(np.uint8), np.ones((3, 3), np.uint8)).astype(np.float32)
    keep = cv2.GaussianBlur(keep, (0, 0), 1.2)
    # Inside the figure show the painting as it is, but with its paper set to the page paper
    # color (scaled by the local paper tone, never brighter), so an enclosed white robe or the
    # gap between a bow and its string matches the page around it.
    ratio = rgb / paper * (paper.mean() / np.maximum(local, 1))[..., None]
    inner = np.array(PAGE_PAPER, np.float32) * np.minimum(ratio, 1)
    # The soft edge uses the inside color too: the ink-only color there is a dark fill value
    # and would draw a grey ring around the figure.
    color = np.where(keep[..., None] > 0.002, inner, base[..., :3])
    alpha = np.maximum(base[..., 3] / 255, keep)
    return Image.fromarray(np.dstack([color, alpha * 255]).astype(np.uint8), "RGBA")


def erase(img, boxes):
    """Paint paper over unwanted bits of a raw painting (an extra hand, a stray stroke).

    Each item is {"box": [x0, y0, x1, y1], "kind": "skin" | "ink" | "all"} in raw pixels.
    Pixels of that kind inside the box, grown by 3 px, become paper; the edge is blurred 2 px.
    """
    import cv2  # comes with mflux

    rgb = np.asarray(img.convert("RGB"), dtype=np.float32)
    paper = paper_color(rgb)
    lum = rgb.mean(axis=2)
    mask = np.zeros(lum.shape, np.uint8)
    for item in boxes:
        x0, y0, x1, y1 = item["box"]
        kind = item.get("kind", "all")
        if kind == "skin":
            hit = (rgb[..., 0] - rgb[..., 2] > 16) & (lum > 95)
        elif kind == "ink":
            hit = lum < paper.mean() - 30
        else:
            hit = np.ones(lum.shape, bool)
        part = np.zeros(lum.shape, bool)
        part[y0:y1, x0:x1] = hit[y0:y1, x0:x1]
        mask |= part.astype(np.uint8)
    mask = cv2.dilate(mask, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))
    soft = cv2.GaussianBlur(mask.astype(np.float32), (0, 0), 2)[..., None]
    out = rgb * (1 - soft) + paper * soft
    return Image.fromarray(out.astype(np.uint8), "RGB")


def smooth_noise(w, h, rng, cells):
    """Value noise: a small random grid blown up with bicubic smoothing."""
    grid = Image.fromarray((rng.random((cells[1], cells[0])) * 255).astype(np.uint8), "L")
    return np.asarray(grid.resize((w, h), Image.BICUBIC), dtype=np.float32) / 255


def mist(size, paper, seed, band):
    """Paper-colored fog: a few soft horizontal clouds around the band height (0 top, 1 bottom)."""
    w, h = size
    rng = np.random.default_rng(seed)
    n = 0.6 * smooth_noise(w, h, rng, (6, 4)) + 0.4 * smooth_noise(w, h, rng, (14, 9))
    y = np.linspace(0, 1, h)[:, None]
    shape = np.exp(-(((y - band) / 0.11) ** 2))
    a = np.clip((n - 0.42) * 2.2, 0, 1) * shape * 0.55
    rgba = np.zeros((h, w, 4), np.float32)
    rgba[..., :3] = paper
    rgba[..., 3] = a * 255
    return Image.fromarray(rgba.astype(np.uint8), "RGBA").filter(ImageFilter.GaussianBlur(6))


def raw(name, layer, aspect, seed):
    return RAW / f"{name}-{layer}-{aspect}-s{seed}.png"


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("scenes", nargs="*")
    parser.add_argument("--sheet")
    parser.add_argument("--portrait-sheet")
    parser.add_argument("--portraits", nargs="*", help="only these portraits (no names = all), skip scenes and weapons")
    args = parser.parse_args()
    config = json.loads((HERE / "scenes.json").read_text(encoding="utf-8"))
    only_portraits = args.portraits is not None
    names = [] if only_portraits else args.scenes or list(config["scenes"])
    OUT.mkdir(parents=True, exist_ok=True)
    previews = {"l": [], "p": []}
    for name in names:
        scene = config["scenes"][name]
        for aspect in ("l", "p"):
            size = tuple(config["out"][aspect])
            bg_raw = raw(name, "bg", aspect, scene["seed"][aspect])
            if not bg_raw.exists():
                print(f"skip {name} {aspect}: missing {bg_raw.name}")
                continue
            bg = Image.open(bg_raw).convert("RGB")
            # The model sometimes paints a thin paper edge; trim 1% on every side.
            mx, my = bg.width // 100, bg.height // 100
            bg = cover(bg.crop((mx, my, bg.width - mx, bg.height - my)), size)
            paper = paper_color(np.asarray(bg, dtype=np.float32))
            band = scene.get("mist", {}).get(aspect, 0.62)
            layers = {"bg": bg, "mid": mist(size, paper, scene["seed"][aspect], band)}
            fg_raw = raw(name, "fg", aspect, scene["fg_seed"][aspect])
            layers["fg"] = Image.new("RGBA", size)
            if fg_raw.exists():
                # The fg strip spans the full width and sits on the bottom edge.
                strip = ink_to_alpha(Image.open(fg_raw))
                strip = strip.resize((size[0], round(size[0] * strip.height / strip.width)), Image.LANCZOS)
                layers["fg"].alpha_composite(strip, (0, size[1] - strip.height))
            total = 0
            for key, img in layers.items():
                path = OUT / f"{name}-{key}-{aspect}.webp"
                img.save(path, "WEBP", quality=80 if key == "bg" else 82, method=6)
                total += path.stat().st_size
            hexcolor = "#" + "".join(f"{round(c):02x}" for c in paper)
            print(f"{name} {aspect}: {total // 1024} KB, paper {hexcolor}")
            flat = bg.convert("RGBA")
            flat.alpha_composite(layers["mid"])
            flat.alpha_composite(layers["fg"])
            previews[aspect].append((name, flat.convert("RGB")))
    # Weapons for the rack: ink on a transparent tall card.
    for key, arm in ({} if only_portraits else config.get("arms", {})).items():
        arm_raw = raw(f"arm-{key}", "arm", "v", arm["seed"])
        if arm_raw.exists():
            img = ink_to_alpha(Image.open(arm_raw)).resize((480, 960), Image.LANCZOS)
            if arm.get("flip"):
                # The model drew it upside down; the page wants the tip on top.
                img = img.transpose(Image.FLIP_TOP_BOTTOM)
            img.save(OUT / f"arm-{key}.webp", "WEBP", quality=82, method=6)
            previews.setdefault("arms", []).append((key, img))
    # Character portraits: one standing figure on a transparent 3:4 card.
    for key, person in config.get("portraits", {}).items():
        if args.portraits and key not in args.portraits:
            continue
        src = RAW / f"portrait-{key}-v-s{person['seed']}.png"
        if not src.exists():
            print(f"skip portrait {key}: missing {src.name}")
            continue
        img = Image.open(src)
        if person.get("erase"):
            # Fix the raw painting first, e.g. remove the right hand of a one-armed man.
            img = erase(img, person["erase"])
        if person.get("mirror"):
            # Flip left to right, e.g. so the sword sits in the hand the story needs.
            img = img.transpose(Image.FLIP_LEFT_RIGHT)
        img = figure_to_alpha(img).resize(tuple(config["portrait_out"]), Image.LANCZOS)
        path = OUT / f"portrait-{key}.webp"
        img.save(path, "WEBP", quality=82, method=6)
        print(f"portrait {key} s{person['seed']}: {path.stat().st_size // 1024} KB")
        previews.setdefault("portraits", []).append((key, img))
    if args.sheet:
        sheet(previews, Path(args.sheet))
    if args.portrait_sheet and previews.get("portraits"):
        sheet({"portraits": previews["portraits"]}, Path(args.portrait_sheet), PAGE_PAPER)


def sheet(previews, path, card_color=(236, 229, 214)):
    """Grids (wide, tall, weapons, portraits) stacked, each tile labeled with its id."""
    tiles = []
    for aspect, cols, width in (("l", 4, 480), ("p", 7, 270), ("arms", 8, 240), ("portraits", 6, 300)):
        items = previews.get(aspect)
        if not items:
            continue
        th = round(width * items[0][1].height / items[0][1].width)
        grid = Image.new("RGB", (cols * width, -(-len(items) // cols) * (th + 22)), card_color if aspect == "portraits" else "white")
        draw = ImageDraw.Draw(grid)
        for i, (name, img) in enumerate(items):
            x, y = (i % cols) * width, (i // cols) * (th + 22)
            tile = img.resize((width, th), Image.LANCZOS)
            if tile.mode == "RGBA":
                # Show transparent weapons on the paper they will sit on.
                card = Image.new("RGBA", tile.size, (*card_color, 255))
                card.alpha_composite(tile)
                tile = card.convert("RGB")
            grid.paste(tile, (x, y + 22))
            draw.text((x + 6, y + 5), name, fill="black")
        tiles.append(grid)
    out = Image.new("RGB", (max(t.width for t in tiles), sum(t.height for t in tiles)), "white")
    y = 0
    for t in tiles:
        out.paste(t, (0, y))
        y += t.height
    out.save(path, quality=85)
    print(f"sheet {path}")


if __name__ == "__main__":
    main()

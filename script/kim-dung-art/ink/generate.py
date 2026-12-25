"""Paint the ink wash art for the Kim Dung page with a local image model.

Needs mflux cloned next to this repo (../mflux, with its own .venv):
  ../mflux/.venv/bin/python script/kim-dung-art/ink/generate.py [options]

Options:
  --scenes hero viet-nu   only these scenes (default: all)
  --aspects l p           l = wide (desktop), p = tall (phone)
  --layers bg fg          bg = full painting, fg = one foreground element on white
  --seeds 1 2 3           try these seeds instead of the ones in scenes.json
  --arms heavy saber      paint the weapons for the weapon rack instead (no names = all)
  --portraits hu-truc     paint the character portraits instead (no names = all)
  --force                 paint again even if the file exists

Raw PNGs go to .cache/kim-dung-ink/<scene>-<layer>-<aspect>-s<seed>.png (not in git);
portraits go to .cache/kim-dung-ink/portrait-<id>-v-s<seed>.png.
compose.py turns the chosen seeds into the webp files the page loads.
"""
import argparse
import gc
import json
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
RAW = ROOT / ".cache" / "kim-dung-ink"
MODEL_PATH = "filipstrand/Z-Image-Turbo-mflux-4bit"
STEPS = 9


def load_config():
    return json.loads((HERE / "scenes.json").read_text(encoding="utf-8"))


def build_prompt(config, scene, layer, aspect):
    if layer == "bg":
        return f"{config['style']} {config['layout'][aspect]} {scene['bg']}"
    return f"{config['fg_style']} {scene['fg']}"


def raw_path(name, layer, aspect, seed):
    return RAW / f"{name}-{layer}-{aspect}-s{seed}.png"


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--scenes", nargs="*")
    parser.add_argument("--aspects", nargs="*", default=["l", "p"])
    parser.add_argument("--layers", nargs="*", default=["bg", "fg"])
    parser.add_argument("--seeds", nargs="*", type=int)
    parser.add_argument("--arms", nargs="*")
    parser.add_argument("--portraits", nargs="*")
    parser.add_argument("--force", action="store_true")
    args = parser.parse_args()

    config = load_config()
    only_extra = args.arms is not None or args.portraits is not None
    names = [] if only_extra else args.scenes or list(config["scenes"])
    jobs = []
    for key in (args.portraits or list(config["portraits"])) if args.portraits is not None else []:
        person = config["portraits"][key]
        for seed in args.seeds or [person["seed"]]:
            out = RAW / f"portrait-{key}-v-s{seed}.png"
            if args.force or not out.exists():
                jobs.append((key, "portrait", "v", seed, f"{config['portrait_style']} {person['prompt']}", out))
    for key in (args.arms or list(config["arms"])) if args.arms is not None else []:
        arm = config["arms"][key]
        for seed in args.seeds or [arm["seed"]]:
            out = raw_path(f"arm-{key}", "arm", "v", seed)
            if args.force or not out.exists():
                jobs.append((key, "arm", "v", seed, f"{arm.get('style', config['arms_style'])} {arm['prompt']}", out))
    for name in names:
        scene = config["scenes"][name]
        for layer in args.layers:
            for aspect in args.aspects:
                seeds = args.seeds or [scene["seed" if layer == "bg" else "fg_seed"][aspect]]
                for seed in seeds:
                    out = raw_path(name, layer, aspect, seed)
                    if out.exists() and not args.force:
                        continue
                    jobs.append((name, layer, aspect, seed, build_prompt(config, scene, layer, aspect), out))
    if not jobs:
        print("Nothing to paint.")
        return

    # Import late so --help and empty runs stay fast.
    import mlx.core as mx
    from mflux.models.common.config import ModelConfig
    from mflux.models.z_image import ZImage

    RAW.mkdir(parents=True, exist_ok=True)
    model = ZImage(model_config=ModelConfig.z_image_turbo(), model_path=MODEL_PATH)
    for i, (name, layer, aspect, seed, prompt, out) in enumerate(jobs, 1):
        if layer in ("arm", "portrait"):
            width, height = config["arms_size" if layer == "arm" else "portrait_size"]
        else:
            width, height = config["size" if layer == "bg" else "fg_size"][aspect]
        start = time.time()
        image = model.generate_image(seed=seed, prompt=prompt, num_inference_steps=STEPS, width=width, height=height)
        image.save(path=str(out), overwrite=True)
        print(f"[{i}/{len(jobs)}] {out.name} {time.time() - start:.0f}s", flush=True)
        del image
        gc.collect()
        mx.clear_cache()


if __name__ == "__main__":
    main()

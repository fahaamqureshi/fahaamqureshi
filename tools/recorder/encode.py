"""Turn recorded frames into seamless, compact animated WebP loops.

Usage: python3 -I encode.py <frames_root> <out_dir>

- header: already returns to its first state, so it is used as is.
- spade/blueprint/onemuslim: cut at the frame that best matches frame 0 (one turn,
  or half a turn for mirror-symmetric shapes).
- vr: a single still frame.
- footer: glyph rain never repeats, so the last second fades into the first.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

FPS = 20
SCALE = 0.75  # recorded at 2x; publish at 1.5x for a sharp but light file
QUALITY = 72


def load(directory):
    return [Image.open(p).convert("RGBA") for p in sorted(Path(directory).glob("*.png"))]


def loop_end(frames, min_index):
    """Index of the frame most like frame 0, searched after min_index."""
    small = lambda im: np.asarray(im.convert("L").resize((220, 150)), dtype=np.float32)
    first = small(frames[0])
    errors = [(float(np.mean((small(f) - first) ** 2)), i)
              for i, f in enumerate(frames) if i >= min_index]
    err, best = min(errors)
    neighbour = float(np.mean((small(frames[1]) - first) ** 2))
    print(f"  loop at frame {best}: diff {err:.1f} (one-frame diff {neighbour:.1f})")
    return best


def crossfade_loop(frames, fade):
    """Drop the first `fade` frames and blend the tail into them, so the end flows into the start."""
    body = frames[fade:]
    tail_start = len(body) - fade
    out = list(body[:tail_start])
    for j in range(fade):
        alpha = (j + 1) / (fade + 1)
        out.append(Image.blend(body[tail_start + j], frames[j], alpha))
    return out


def save(frames, path):
    w, h = frames[0].size
    size = (round(w * SCALE), round(h * SCALE))
    frames = [f.resize(size, Image.LANCZOS) for f in frames]
    frames[0].save(path, save_all=True, append_images=frames[1:], duration=1000 // FPS,
                   loop=0, quality=QUALITY, method=6, lossless=False)
    print(f"  {path.name}: {len(frames)} frames, {size[0]}x{size[1]}, {path.stat().st_size // 1024} KB")


def main():
    root, out = Path(sys.argv[1]), Path(sys.argv[2])
    out.mkdir(parents=True, exist_ok=True)
    print("header"); save(load(root / "header"), out / "header.webp")
    for name in ("spade", "blueprint", "onemuslim"):
        print(name)
        frames = load(root / name)
        save(frames[:loop_end(frames, 50)], out / f"{name}.webp")
    print("vr")
    still = load(root / "vr")[0]
    size = (round(still.width * SCALE), round(still.height * SCALE))
    still.resize(size, Image.LANCZOS).save(out / "vr.webp", quality=85, method=6)
    print("footer"); save(crossfade_loop(load(root / "footer"), FPS), out / "footer.webp")


if __name__ == "__main__":
    main()

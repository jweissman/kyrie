#!/usr/bin/env python3
"""Prints the plates that open the books' chapters (OR-10941, DR-379): each picture of assets/illustrations named in
data/paintings/openings.json made into a plate in the books' one ink.

  python3 scripts/book-openings.py            every plate
  python3 scripts/book-openings.py wonders    the plate of one chapter

A new picture is made the same way: put it in assets/illustrations, name it in openings.json under the one chapter it
shows, with what it shows in words, and run this. The original is only read.

The pictures are dark paintings by lantern light and the books are parchment, so the light is remade before it is
printed. Its slow part (how dark each corner of the room is) is drawn together, so that no corner prints as a black
slab; its quick part (faces, folds, stones) is kept and deepened, so that the figures stand clear. The whole is then
set to one evenness of ink, the same for every plate, and diffused to ink and clear paper by the entries' own Atkinson
diffusion (scripts/ink-plates.py), so that a chapter's plate and its entries' plates are one hand. Written as a
two-colour PNG under web/reader/paintings/openings, its width and height into openings.json. The ruled edge is the
page's (Folio.plates, books.css). Needs Pillow and numpy.
"""
import importlib.util, json, os, sys
import numpy as np
from PIL import Image

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
DATA = os.path.join(ROOT, 'data/paintings/openings.json')
OUT = os.path.join(ROOT, 'web/reader/paintings/openings')
spec = importlib.util.spec_from_file_location('ink_plates', os.path.join(ROOT, 'scripts/ink-plates.py'))
ink_plates = importlib.util.module_from_spec(spec)
spec.loader.exec_module(ink_plates)

# How wide a plate is printed (one lying, one standing): about twice its width on the page, for a phone's fine pixels.
LYING, STANDING = 960, 700
# How light a plate is on the whole, its darkest (1 is bare paper), and how far its forms are deepened.
MEAN, DARKEST, DETAIL = .40, .05, .84


def blur(a, s):
    r = int(3 * s + .5)
    k = np.exp(-.5 * (np.arange(-r, r + 1) / s) ** 2)
    k /= k.sum()
    for axis in (0, 1):
        padded = np.pad(a, [(r, r) if i == axis else (0, 0) for i in (0, 1)], mode='edge')
        a = np.apply_along_axis(lambda line: np.convolve(line, k, mode='valid'), axis, padded)
    return a


def light(name):
    img = Image.open(os.path.join(ROOT, 'assets/illustrations', f'{name}.png')).convert('RGB')
    w, h = img.size
    wide = LYING if w >= h else STANDING
    img = img.resize((wide, round(h * wide / w)), Image.LANCZOS)
    return np.asarray(img).astype('float64') / 255 @ np.array([.299, .587, .114])


def remade(v):
    """The picture's light remade for paper, 0 to 1."""
    lg = np.log(np.maximum(v, .012))
    slow = blur(lg, v.shape[1] / 36)
    lo, hi = np.percentile(slow, 3), np.percentile(slow, 99.5)
    room = 1 / (1 + np.exp(-((slow - lo) / (hi - lo) - .5) * 3.2))
    room = (room - room.min()) / (room.max() - room.min())
    out = (.30 + .62 * room) * np.exp(np.clip(lg - slow, -1.6, 1.4) * DETAIL)
    out = np.clip(out / np.percentile(out, 99.3), 0, 1)
    gamma = 1.0
    for _ in range(20):
        gamma *= 1 + ((out ** gamma).mean() - MEAN) * .8
    return DARKEST + (1 - DARKEST) * out ** gamma


def plate(name):
    v = remade(light(name)) * 255
    ink = ink_plates.atkinson(v.tolist())
    out = Image.new('P', (v.shape[1], v.shape[0]))
    out.putpalette([255, 255, 255, *ink_plates.INK])
    out.putdata(list(ink))
    os.makedirs(OUT, exist_ok=True)
    dest = os.path.join(OUT, f'{name}.png')
    out.save(dest, transparency=0, optimize=True, bits=1)
    print(f'{os.path.relpath(dest, ROOT)} {out.size[0]}x{out.size[1]}, {os.path.getsize(dest) / 1024:.0f} KB, '
          f'{sum(ink) / len(ink):.0%} ink')
    return out.size


if __name__ == '__main__':
    with open(DATA) as f:
        data = json.load(f)
    for chapter in sys.argv[1:] or data['openings']:
        o = data['openings'][chapter]
        o['width'], o['height'] = plate(o['from'])
    with open(DATA, 'w') as f:
        f.write(json.dumps(data, indent=2, ensure_ascii=False) + '\n')

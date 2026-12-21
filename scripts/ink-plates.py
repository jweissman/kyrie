#!/usr/bin/env python3
"""Prints the encyclopedia's plates in ink: each painting an entry of the books shows, converted to one bit, the
book's ink on nothing, for the books' parchment (the owner, 13 December: the photo negative on the dark glass "really
doesn't work", the muddy dark ground before it made the images stick out; the lead's call: plates in 1-2 bit ink;
doc/architecture/mission-22/beta/asks/2026-12-13-encyclopedia.md (archived: docs-decisions-2026-12-28), OR-8507).

  python3 scripts/ink-plates.py animals/badger plants/betony …   (or the list on stdin, one a line)
  bun scripts/ink-plates.ts                                       (every plate the books show, from the book itself)

Each painting under web/reader/paintings (WebP) is read for its light alone. Where it was painted on a plain ground (a
beast's apricot, a plant's cream: the median of its edge, which varies little), each channel is raised by the ground's
inverse so that the ground goes to white and is let go, and the subject is all that is printed; a painting with no
plain ground (a scene to its edges, the stag's) is printed whole, as a boxed engraving; and a painting already cut out
on nothing (an item's: its edge clear) has no ground to lift, its subject printed by its light with its lightest kept
a stipple short of the paper, so that a flame, the froth on an ale or a glint is printed, never let go with the ground
(the owner, 10 December: the plates of arms.html looked sliced, their lights gone). Its light then stretched to its
own first percentile, its middle tones deepened a little, and diffused to the two by Atkinson's error diffusion, as the
Spectrum's paintings are (web/reader/spectrum/zx-filter.ts: it keeps the darks dark and the lights clean). Written as a
two-colour PNG under web/reader/paintings/ink, its paper clear and its ink the books' plate ink (Folio.ink.plate,
held equal by test/small/ink-plates). Needs Pillow. The book reads the copies, never this.
"""
import os, sys
from PIL import Image, ImageChops, ImageFilter

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
SRC = os.path.join(ROOT, 'web/reader/paintings')
OUT = os.path.join(SRC, 'ink')
INK = (0x2A, 0x1C, 0x10)
# How far past white the ground is lifted (a ground a few points off its family's still goes clear), how much the
# middle tones are deepened, and how even an edge must be to count as a plain ground (its channels' spread).
LIFT, GAMMA, PLAIN = 1.05, 1.2, 26.0
# A painting is cut out where most of its edge is clear; its tones above the knee drawn in, its lightest printed this
# far from the paper, its middle as before.
CUT, KNEE, CEIL = .6, .7, .9
# How much of a cut-out subject must have ink within four pixels: below it, its lights were let go (before the cut-out
# was known, the chalk's 75%, 15 plates of 314 under this; since, none under 99.8%).
COVERED = .97


def edge(img):
    """The opaque pixels of its edge, and how much of its edge is clear."""
    w, h = img.size
    px = img.load()
    band = max(4, w // 40)
    out, clear = [], 0
    for y in range(h):
        for x in range(w):
            if x < band or y < band or x >= w - band or y >= h - band:
                if px[x, y][3] > 128:
                    out.append(px[x, y][:3])
                else:
                    clear += 1
    return out, clear / max(1, clear + len(out))


def median(values):
    s = sorted(values)
    return s[len(s) // 2] if s else 255


def spread(values):
    s = sorted(values)
    return s[int(len(s) * .9)] - s[int(len(s) * .1)] if s else 0


def ground(img):
    """The plain ground a painting was painted on, None where its edge is a scene, 'cut' where it is cut out."""
    e, clear = edge(img)
    if clear > CUT:
        return 'cut'
    if len(e) < 50:
        return (250, 246, 238)
    chans = [[p[i] for p in e] for i in range(3)]
    if max(spread(c) for c in chans) > PLAIN:
        return None
    return tuple(median(c) for c in chans)


def light(img, g):
    w, h = img.size
    px = img.load()
    keyed = [[0.0] * w for _ in range(h)]
    for y in range(h):
        row = keyed[y]
        for x in range(w):
            r, gg, b, a = px[x, y]
            if a < 128:
                row[x] = 1.0
                continue
            if g and g != 'cut':
                r, gg, b = (min(1.0, c * LIFT / max(1, k)) for c, k in zip((r, gg, b), g))
            else:
                r, gg, b = r / 255, gg / 255, b / 255
            v = .299 * r + .587 * gg + .114 * b
            row[x] = KNEE + (v - KNEE) * (CEIL - KNEE) / (1 - KNEE) if g == 'cut' and v > KNEE else v
    flat = sorted(v for row in keyed for v in row)
    lo = flat[len(flat) // 100]
    span = max(1e-3, 1 - lo)
    return [[min(1.0, max(0.0, (v - lo) / span)) ** GAMMA * 255 for v in row] for row in keyed]


def atkinson(v):
    """Each pixel ink or paper, an eighth of its error to each of six neighbours, a quarter let go."""
    h, w = len(v), len(v[0])
    ink = bytearray(w * h)
    for y in range(h):
        row = v[y]
        below = v[y + 1] if y + 1 < h else None
        two = v[y + 2] if y + 2 < h else None
        for x in range(w):
            old = row[x]
            dark = old <= 127
            ink[y * w + x] = 1 if dark else 0
            e = (old - (0 if dark else 255)) / 8
            if x + 1 < w: row[x + 1] += e
            if x + 2 < w: row[x + 2] += e
            if below is not None:
                if x: below[x - 1] += e
                below[x] += e
                if x + 1 < w: below[x + 1] += e
            if two is not None: two[x] += e
    return ink


def plate(name):
    src = os.path.join(SRC, f'{name}.webp')
    img = Image.open(src).convert('RGBA')
    g = ground(img)
    ink = atkinson(light(img, g))
    out = Image.new('P', img.size)
    out.putpalette([255, 255, 255, *INK])
    out.putdata(list(ink))
    if g == 'cut':
        covered(name, img, ink)
    dest = os.path.join(OUT, f'{name}.png')
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    out.save(dest, transparency=0, optimize=True, bits=1)
    return dest


def covered(name, img, ink):
    """A cut-out plate refused where its subject is printed short: part of it with no ink near."""
    near = Image.new('L', img.size)
    near.putdata([255 if i else 0 for i in ink])
    near = near.filter(ImageFilter.MaxFilter(9))
    body = img.getchannel('A').point(lambda a: 255 if a > 128 else 0)
    whole, kept = body.histogram()[255], ImageChops.multiply(near, body).histogram()[255]
    if whole and kept / whole < COVERED:
        raise SystemExit(f'{name}: {kept / whole:.1%} of its subject printed, under {COVERED:.0%}')


if __name__ == '__main__':
    names = sys.argv[1:] or [l.strip() for l in sys.stdin if l.strip()]
    for n in names:
        print(os.path.relpath(plate(n), ROOT))

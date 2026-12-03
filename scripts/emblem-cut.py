#!/usr/bin/env python3
"""Cuts the owner's emblem sheets (assets/emblems/*.png) into ink on nothing (see data/paintings/emblems.json, `drawn`).

  python3 scripts/emblem-cut.py           cut every cell of every sheet the registry names, writing its WebP
  python3 scripts/emblem-cut.py --check   cut afresh in memory and say where a copy is missing or is not that cut
  python3 scripts/emblem-cut.py 'items i.png'   only the sheets named

Each sheet is three by three drawings in sepia on parchment, read in reading order, with thin dark rules between the
cells (and, on some, about the whole). The rules are found as on the player characters' sheets (scripts/pc-portraits.py):
a rule is a line of the sheet darker than the parchment a few pixels either side of it along most of its length, sought
near each third; where none is found the third itself is taken. Within a cell, inset from its rules, the parchment is the
lighter part of the cell (its 88th percentile of luminance) and the ink its darkest; each pixel's alpha is how far it is
from the paper toward the ink, the faint grain of the paper let go, and its colour the ink it would have been laid with
on that paper (un-composited), so that it lies on any paper, the folio's or the dark's. The cell is set square and written
at its size (256 for an emblem, 384 for a plate) as WebP under web/reader/paintings. A plate (the wonders' sheet:
each a singular thing, never an emblem) is its cell whole, its parchment kept: its light crystals are drawn in light,
which a cut to ink would lose.

A development aid and the images lane's check (test/emblem-cut-images): the game reads the copies and the registry,
never the sheets. Needs Pillow.
"""
import io, json, os, sys
from PIL import Image

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
REGISTRY = os.path.join(ROOT, 'data/paintings/emblems.json')
SHEETS = os.path.join(ROOT, 'assets/emblems')
OUT = os.path.join(ROOT, 'web/reader/paintings')
# A rule: compared NEAR pixels either side, DARKER by this much, along this part of its length; sought within DRIFT
# (a part of the sheet's side) of its third; a cell begins INSET pixels in from its rule.
NEAR, DARKER, ALONG, DRIFT, INSET = 6, 6, 0.35, 0.09, 8
# The paper's grain let go: what is less than FLOOR of the way to the ink is paper.
FLOOR = 0.16
SIZES = {'emblem': 256, 'plate': 384}
# How near a fresh cut must be to its copy, both made GLANCE pixels square: a mean difference of a channel (alpha
# included) out of 255.
GLANCE, TOLERANCE = 32, 4.0


def lum(p):
    return 0.2126 * p[0] + 0.7152 * p[1] + 0.0722 * p[2]


def rules(im):
    """The sheet's four boundaries on each axis: (columns, rows), each a list of (end of cell before, start of after)."""
    g = im.convert('L')
    w, h = g.size

    data = g.tobytes()

    def profile(n, m, at):
        # Every fourth pixel along a line is enough to tell a rule from the parchment.
        out = []
        for i in range(n):
            lo, hi = max(0, i - NEAR), min(n - 1, i + NEAR)
            hits = sum(1 for j in range(0, m, 4) if at(i, j) < min(at(lo, j), at(hi, j)) - DARKER)
            out.append(hits / ((m + 3) // 4))
        return out

    def bounds(prof, n):
        found = []
        for k in range(4):
            mid = k * n / 3
            lo, hi = int(max(0, mid - DRIFT * n)), int(min(n - 1, mid + DRIFT * n))
            near = [i for i in range(lo, hi + 1) if prof[i] >= ALONG]
            if not near:
                found.append((min(n - 1, int(mid)), max(0, int(mid))))
                continue
            # The run of rule lines nearest the third.
            best = min(near, key=lambda i: abs(i - mid))
            a = b = best
            while a - 1 >= 0 and prof[a - 1] >= ALONG * 0.6:
                a -= 1
            while b + 1 < n and prof[b + 1] >= ALONG * 0.6:
                b += 1
            found.append((a - 1, b + 1))
        return found

    cols = bounds(profile(w, h, lambda i, j: data[j * w + i]), w)
    rows = bounds(profile(h, w, lambda i, j: data[i * w + j]), h)
    return cols, rows


def plate(im, box, size):
    """A wonder's plate: its cell whole, its parchment kept (the page multiplies it into its own paper, as the
    creatures' plates are), set square on its own paper."""
    cell = im.crop(box)
    side = max(cell.size)
    tone = sorted(cell.convert('L').getdata())[int(cell.size[0] * cell.size[1] * 0.88)]
    corner = cell.getpixel((2, 2))
    sq = Image.new('RGB', (side, side), corner if lum(corner) >= tone - 30 else (tone, tone, tone))
    sq.paste(cell, ((side - cell.size[0]) // 2, (side - cell.size[1]) // 2))
    return sq.resize((size, size), Image.LANCZOS)


def cut(im, box, size):
    cell = im.crop(box)
    px = list(cell.get_flattened_data()) if hasattr(cell, 'get_flattened_data') else list(cell.getdata())
    ls = [lum(p) for p in px]
    s = sorted(ls)
    paper, ink = s[int(len(s) * 0.88)], s[int(len(s) * 0.005)]
    near = [p for p, l in zip(px, ls) if l > paper - 6] or px
    tone = [sum(p[i] for p in near) / len(near) for i in range(3)]
    data = []
    span = max(1.0, paper - ink)
    for p, l in zip(px, ls):
        a = max(0.0, min(1.0, (paper - l) / span))
        a = max(0.0, (a - FLOOR) / (1 - FLOOR)) ** 0.9
        if a < 0.02:
            data.append((0, 0, 0, 0))
            continue
        rgb = tuple(max(0, min(255, round((p[i] - (1 - a) * tone[i]) / a))) for i in range(3))
        data.append(rgb + (round(a * 255),))
    o = Image.new('RGBA', cell.size)
    o.putdata(data)
    side = max(cell.size)
    sq = Image.new('RGBA', (side, side))
    sq.paste(o, ((side - cell.size[0]) // 2, (side - cell.size[1]) // 2))
    return sq.resize((size, size), Image.LANCZOS)


def cells(sheet):
    im = Image.open(os.path.join(SHEETS, sheet['sheet'])).convert('RGB')
    cols, rows = rules(im)
    size = SIZES[sheet.get('kind', 'emblem')]
    for k, cid in enumerate(sheet['cells']):
        r, c = divmod(k, 3)
        box = (cols[c][1] + INSET, rows[r][1] + INSET, cols[c + 1][0] - INSET, rows[r + 1][0] - INSET)
        made = plate(im, box, size) if sheet.get('kind') == 'plate' else cut(im, box, size)
        yield cid, os.path.join(OUT, sheet['path'], f'{cid}.webp'), made, box


def glance(im):
    return list(im.convert('RGBA').resize((GLANCE, GLANCE), Image.BILINEAR).getdata())


def main(check):
    drawn = json.load(open(REGISTRY))['drawn']
    bad = 0
    only = [a for a in sys.argv[1:] if not a.startswith('--')]
    for sheet in drawn['sheets']:
        if only and sheet['sheet'] not in only:
            continue
        for cid, path, im, box in cells(sheet):
            if check:
                if not os.path.exists(path):
                    print(f'missing {path}')
                    bad += 1
                    continue
                a, b = glance(im), glance(Image.open(path))
                d = sum(abs(x - y) for p, q in zip(a, b) for x, y in zip(p, q)) / (len(a) * 4)
                if d > TOLERANCE:
                    print(f'{path}: {d:.1f} from its cut')
                    bad += 1
                continue
            os.makedirs(os.path.dirname(path), exist_ok=True)
            buf = io.BytesIO()
            im.save(buf, 'WEBP', quality=82, method=6)
            open(path, 'wb').write(buf.getvalue())
            print(f'{sheet["sheet"]} {cid} {box} -> {os.path.relpath(path, ROOT)}')
    if check and bad:
        sys.exit(1)


if __name__ == '__main__':
    main('--check' in sys.argv)

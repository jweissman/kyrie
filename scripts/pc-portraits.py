#!/usr/bin/env python3
"""Cuts the portraits of player characters out of the sheets in assets/pcs (see data/paintings/pcs.json).

  python3 scripts/pc-portraits.py           cut every portrait, write its copies and its box back to the manifest
  python3 scripts/pc-portraits.py --check   cut afresh in memory and say where a copy or a box is not that cut

Each sheet is three by three paintings, of two kinds.

The old matrices (assets/pcs/old/: a calling to a column, a people to a row) are paintings in gold frames. A cell's
opening is found by its frame, not by thirds: the bars between the cells are the columns and rows of the sheet that
are gold nearly all the way along. Within the opening the frame's arches reach into the corners, so the square cut
about the face (where the manifest says the face sits) is kept clear of every gold pixel joined to the frame there.
The heads in these paintings fill their frames, the crown often at the frame's top: the square is set with the face
half way down it, so that as much as the painting has over the head is kept, and where the arches are in the way it is
made smaller before it is moved down (moved down, it had cut the crowns of elves and birdfolk; the owner, 7 November).

The sheets of 29 November (one people to a sheet, assets/pcs/*.png) are paintings on parchment with thin dark rules
between the cells, and about the whole. A rule is a line of the sheet darker than the parchment a few pixels either
side of it nearly all the way along; the cells are found by their rules, and where a rule is faint (a sheet whose
paintings meet without one) by thirds of what lies within the outer rules, which are the parchment's edges where they
show. A cell found by its rules must be near a third of the sheet, or the cut stops and says so. The square about the
face is the part of the cell's shorter side the manifest gives (side, for a figure painted whole, whose head is small),
the face half way down it, kept within the cell.

Each square is written small, for a fighter's card, and medium, for the company's page, as WebP under
web/reader/paintings/pcs; its box is written back to the manifest, and where the face sits in it (at), for the page to
keep it in view. Needs Pillow. A development aid and the images lane's check (test/pc-portraits-images): the game reads
the copies and the manifest, never the sheets.
"""
import json, os, sys
from collections import deque
from PIL import Image, ImageChops

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
MANIFEST = os.path.join(ROOT, 'data/paintings/pcs.json')
OUT = os.path.join(ROOT, 'web/reader')
# The square's side as a part of the opening's shorter side, how far down it the face sits, the least clearance from
# the opening's edge, how far into each corner the arches reach, and how wide a strip along each edge is frame.
SIDE, AT, MARGIN, CORNER, EDGE = 0.62, 0.5, 8, 110, 6
SIZES = {'file': 160, 'medium': 320}
# A ruled sheet: how far either side a rule is compared, how much darker it is, how much of its length must be so,
# how far a rule may lie from its third (a part of the sheet's side), and how far in from a rule a cell begins.
NEAR, DARKER, ALONG, DRIFT, INSET = 4, 10, 0.3, 0.08, 4
# How near a fresh cut must be to a copy, both made small (a side of GLANCE pixels, so that what the copy lost to being
# written lossily is averaged away), as the mean difference of a channel out of 255: a copy and its cut differ by under 2
# (29 November: 1.8 at most, of 648), a cut moved 6 pixels on its sheet by 8 or more, another cell by far more.
GLANCE, TOLERANCE = 32, 3.0


class Gilt:
    """The old matrices' gold frames (assets/pcs/old/)."""

    @staticmethod
    def gold(p):
        r, g, b = p
        return r > 110 and r - b > 55 and g > b and g > 0.4 * r

    @staticmethod
    def runs(profile, least=0.5):
        out, start = [], None
        for i, v in enumerate(profile + [0]):
            if v >= least and start is None:
                start = i
            if v < least and start is not None:
                out.append((start, i - 1))
                start = None
        return out

    @staticmethod
    def bars(profile, n):
        """Each boundary of the sheet's thirds: where the cell before it ends and the cell after it begins."""
        found, out = Gilt.runs(profile), []
        for k in range(4):
            near = [r for r in found if abs((r[0] + r[1]) / 2 - k * n / 3) < 50]
            out.append((min(r[0] for r in near) - 1 if near else min(n - 1, k * n // 3),
                        max(r[1] for r in near) + 1 if near else max(0, k * n // 3)))
        return out

    @staticmethod
    def openings(px, w, h):
        mask = [[Gilt.gold(px[x, y]) for x in range(w)] for y in range(h)]
        cols = Gilt.bars([sum(mask[y][x] for y in range(h)) / h for x in range(w)], w)
        rows = Gilt.bars([sum(mask[y][x] for x in range(w)) / w for y in range(h)], h)
        return {(r, c): (cols[c][1], rows[r][1], cols[c + 1][0], rows[r + 1][0]) for r in range(3) for c in range(3)}

    @staticmethod
    def frame(px, size, box):
        """The gold joined to the frame about an opening: its bars, the strip along its edges, and its arched corners."""
        (w, h), (x0, y0, x1, y1) = size, box

        def inside(x, y):
            if not (x0 - 4 <= x <= x1 + 4 and y0 - 4 <= y <= y1 + 4 and 0 <= x < w and 0 <= y < h):
                return False
            if x < x0 + EDGE or x > x1 - EDGE or y < y0 + EDGE or y > y1 - EDGE:
                return True
            return (x < x0 + CORNER or x > x1 - CORNER) and (y < y0 + CORNER or y > y1 - CORNER)
        seen, queue = set(), deque()
        for x in range(max(0, x0 - 4), min(w, x1 + 5)):
            for y in range(max(0, y0 - 4), min(h, y1 + 5)):
                outside = x < x0 or x > x1 or y < y0 or y > y1 or (y0 == 0 and y < 3)
                if outside and Gilt.gold(px[x, y]):
                    seen.add((x, y))
                    queue.append((x, y))
        while queue:
            x, y = queue.popleft()
            for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                if (nx, ny) not in seen and inside(nx, ny) and Gilt.gold(px[nx, ny]):
                    seen.add((nx, ny))
                    queue.append((nx, ny))
        return seen

    @staticmethod
    def square(box, face, gilt):
        """The square about the face, made smaller, moved aside or (last) down, until no gold of the frame is in it."""
        x0, y0, x1, y1 = box
        w, h = x1 - x0, y1 - y0
        fx, fy = x0 + face[0] * w, y0 + face[1] * h
        for dy in range(0, 44, 4):
            for shrink in (1, .96, .92, .88, .84, .8):
                s = int(SIDE * min(w, h) * shrink)
                for dx in (0, 4, -4, 8, -8, 12, -12, 16, -16, 20, -20):
                    a = int(min(max(fx - s / 2 + dx, x0 + MARGIN), x1 - MARGIN - s))
                    b = int(min(max(fy - AT * s + dy, y0 + MARGIN + (6 if y0 == 0 else 0)), y1 - MARGIN - s))
                    if not any(a <= x < a + s and b <= y < b + s for x, y in gilt):
                        return [a, b, a + s, b + s]
        raise ValueError(f'No square clear of the frame in {box}')

    @staticmethod
    def cut(image, cells, p):
        box = cells[tuple(p['cell'])]
        return box, Gilt.square(box, p['face'], Gilt.frame(image.load(), image.size, box))


class Ruled:
    """The sheets of 29 November: paintings on parchment, thin dark rules between the cells."""

    @staticmethod
    def profile(grey, axis):
        """How much of each column (axis 0) or row (axis 1) is darker than the sheet a few pixels either side of it."""
        w, h = grey.size
        a, b = ((ImageChops.offset(grey, NEAR, 0), ImageChops.offset(grey, -NEAR, 0)) if axis == 0
                else (ImageChops.offset(grey, 0, NEAR), ImageChops.offset(grey, 0, -NEAR)))
        dark = ImageChops.subtract(ImageChops.darker(a, b), grey).point(lambda v: 255 if v > DARKER else 0)
        line = dark.resize((w, 1) if axis == 0 else (1, h), Image.BOX)
        return [v / 255 for v in line.tobytes()]

    @staticmethod
    def peak(profile, lo, hi):
        """The strongest rule between lo and hi, if any is strong enough to be one."""
        lo, hi = max(0, int(lo)), min(len(profile), int(hi))
        best = max(range(lo, hi), key=lambda i: profile[i], default=None)
        return best if best is not None and profile[best] >= ALONG else None

    @staticmethod
    def rules(profile, n):
        """The four rules along one side of the sheet: the outer two (or its edges), and the two between, each found
        near its third of what lies within the outer, or at that third where the rule is faint."""
        edge = int(DRIFT * n)
        first = Ruled.peak(profile, 0, edge)
        last = Ruled.peak(profile, n - edge, n)
        x0, x1 = first if first is not None else 0, last if last is not None else n - 1
        out = [x0]
        for k in (1, 2):
            third = x0 + k * (x1 - x0) / 3
            found = Ruled.peak(profile, third - DRIFT * n, third + DRIFT * n)
            out.append(found if found is not None else int(round(third)))
        out.append(x1)
        for a, b in zip(out, out[1:]):
            if not 0.25 * n <= b - a <= 0.42 * n:
                raise ValueError(f'cells of {b - a} pixels along a side of {n}: rules at {out}')
        return out

    @staticmethod
    def openings(image):
        grey = image.convert('L')
        w, h = image.size
        cols, rows = Ruled.rules(Ruled.profile(grey, 0), w), Ruled.rules(Ruled.profile(grey, 1), h)
        return {(r, c): (cols[c] + INSET, rows[r] + INSET, cols[c + 1] - INSET, rows[r + 1] - INSET)
                for r in range(3) for c in range(3)}

    @staticmethod
    def cut(image, cells, p):
        x0, y0, x1, y1 = box = cells[tuple(p['cell'])]
        w, h = x1 - x0, y1 - y0
        s = int(p.get('side', SIDE) * min(w, h))
        fx, fy = x0 + p['face'][0] * w, y0 + p['face'][1] * h
        a = int(min(max(fx - s / 2, x0), x1 - s))
        b = int(min(max(fy - AT * s, y0), y1 - s))
        return box, [a, b, a + s, b + s]


def at(box, face, crop):
    """Where the face sits in the square cut, as fractions of its side, across and down."""
    x0, y0, x1, y1 = box
    side = crop[2] - crop[0]
    return [round((x0 + face[0] * (x1 - x0) - crop[0]) / side, 2), round((y0 + face[1] * (y1 - y0) - crop[1]) / side, 2)]


def sheet(path):
    """A sheet's pixels, or a plain word where assets/ is not checked out."""
    if not os.path.exists(path):
        sys.exit(f"{os.path.relpath(path, ROOT)}: the sheets are not checked out here (a builder's worktree has no "
                 "assets/): make a full one, FULL=1 scripts/machine/worktree.sh")
    return Image.open(path).convert('RGB')


def kind(source):
    """The old matrices are gold-framed; every other sheet is ruled."""
    return Gilt if source.startswith('old/') else Ruled


def cuts(manifest):
    """Each portrait as cut afresh: its entry, its box and where its face sits, and its copies' pixels."""
    sheets = {}
    for p in manifest['portraits']:
        if p['source'] not in sheets:
            image = sheet(os.path.join(ROOT, 'assets/pcs', p['source']))
            cells = Gilt.openings(image.load(), *image.size) if kind(p['source']) is Gilt else Ruled.openings(image)
            sheets[p['source']] = (image, cells)
        image, cells = sheets[p['source']]
        box, crop = kind(p['source']).cut(image, cells, p)
        cut = image.crop(tuple(crop))
        yield p, crop, at(box, p['face'], crop), {k: cut.resize((n, n), Image.LANCZOS) for k, n in SIZES.items()}


def difference(a, b):
    """The mean difference of a channel between two images, each made GLANCE pixels square."""
    a, b = (x.convert('RGB').resize((GLANCE, GLANCE), Image.BOX) for x in (a, b))
    return sum(ImageChops.difference(a, b).tobytes()) / (GLANCE * GLANCE * 3)


def check(manifest):
    wrong = []
    for p, crop, where, copies in cuts(manifest):
        if p.get('crop') != crop or p.get('at') != where:
            wrong.append(f"{p['id']}: the manifest's box {p.get('crop')} at {p.get('at')}, a fresh cut's {crop} at {where}")
        for key, fresh in copies.items():
            path = os.path.join(OUT, p[key])
            if not os.path.exists(path):
                wrong.append(f"{p['id']}: no copy at {p[key]}")
                continue
            d = difference(Image.open(path), fresh)
            if d > TOLERANCE:
                wrong.append(f"{p['id']}: {p[key]} is not its cut (a mean difference of {d:.1f})")
    print('\n'.join(wrong) if wrong else f"Every one of {len(manifest['portraits'])} portraits is its cut")
    return not wrong


def write(manifest):
    for p, crop, where, copies in cuts(manifest):
        p['crop'], p['at'] = crop, where
        for key, image in copies.items():
            path = os.path.join(OUT, p[key])
            os.makedirs(os.path.dirname(path), exist_ok=True)
            image.save(path, 'WEBP', quality=80, method=6)
    lines = ',\n'.join(' ' + json.dumps(p) for p in manifest['portraits'])
    with open(MANIFEST, 'w') as f:
        f.write(f'{{\n "about": {json.dumps(manifest["about"])},\n "portraits": [\n{lines}\n ]\n}}\n')
    print(f'Cut {len(manifest["portraits"])} portraits')


def main():
    manifest = json.load(open(MANIFEST))
    if '--check' in sys.argv[1:]:
        sys.exit(0 if check(manifest) else 1)
    write(manifest)


if __name__ == '__main__':
    main()

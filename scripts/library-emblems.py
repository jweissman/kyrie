#!/usr/bin/env python3
"""Cuts the library's emblems out of the owner's sheets (see data/paintings/library.json and bestiary.json).

  python3 scripts/library-emblems.py           cut every emblem and write its copy
  python3 scripts/library-emblems.py --check   cut afresh in memory and say where a copy is not that cut

Each sheet is three by three engravings on parchment with thin dark rules between the cells, as the sheets of player
characters of 29 November are: its cells are found by their rules (scripts/pc-portraits.py's Ruled). The library's
(assets/emblems.png) are the encyclopedia's nine top groups (Planes, Wonders, Gods, Magic, Perks and achievements,
Callings, Lives and professions, Animals, Plants); the bestiary's (assets/emblems-monsters.png) the nine orders of
creatures (Aberration, Beast, Celestial; Construct, Demon, Dragon; Elemental, Fey, Spirit and undead). Each is written
whole as WebP under web/reader/paintings/, at the size the page draws it twice over, its ink kept and its parchment
let go (an alpha from how much darker each pixel is than the sheet's paper), so that it is engraved on whatever paper
the page is, never a square of another parchment laid on it. Needs Pillow. A development aid and the images lane's
check (test/library-emblems-images): the game reads the copies and the manifests, never the sheets.
"""
import importlib.util, json, os, sys
from PIL import Image

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
MANIFESTS = [os.path.join(ROOT, 'data/paintings', f) for f in ('library.json', 'bestiary.json')]
OUT = os.path.join(ROOT, 'web/reader')
SIDE = 256
spec = importlib.util.spec_from_file_location('pc_portraits', os.path.join(ROOT, 'scripts/pc-portraits.py'))
pcs = importlib.util.module_from_spec(spec)
spec.loader.exec_module(pcs)


# The ink: how much darker than the paper a pixel must be to be wholly ink (out of 255 of luminance), and the paper's
# luminance, as a high percentile of the cell's (the paper is most of it).
INK, PAPER = 120, 0.8


def inked(cut):
    """The cut's ink on nothing: each pixel's colour kept, its alpha how much darker it is than the paper."""
    grey = cut.convert('L')
    lum = sorted(grey.tobytes())
    paper = lum[int(PAPER * (len(lum) - 1))]
    alpha = grey.point(lambda v: max(0, min(255, round((paper - v) * 255 / INK))))
    out = cut.convert('RGBA')
    out.putalpha(alpha)
    return out


def cuts(manifest):
    image = pcs.sheet(os.path.join(ROOT, 'assets', manifest['source']))
    cells = pcs.Ruled.openings(image)
    for g in manifest['groups']:
        x0, y0, x1, y1 = cells[tuple(g['cell'])]
        s = min(x1 - x0, y1 - y0)
        a, b = x0 + (x1 - x0 - s) // 2, y0 + (y1 - y0 - s) // 2
        yield g, inked(image.crop((a, b, a + s, b + s)).resize((SIDE, SIDE), Image.LANCZOS))


def flat(image):
    """An emblem laid on white, to be compared as pixels."""
    ground = Image.new('RGBA', image.size, (255, 255, 255, 255))
    return Image.alpha_composite(ground, image.convert('RGBA')).convert('RGB')


def main():
    manifests = [json.load(open(m)) for m in MANIFESTS]
    wrong, n = [], sum(len(m['groups']) for m in manifests)
    for g, cut in (x for m in manifests for x in cuts(m)):
        path = os.path.join(OUT, g['file'])
        if '--check' in sys.argv[1:]:
            if not os.path.exists(path):
                wrong.append(f"{g['id']}: no copy at {g['file']}")
            elif (d := pcs.difference(flat(Image.open(path)), flat(cut))) > pcs.TOLERANCE:
                wrong.append(f"{g['id']}: {g['file']} is not its cut (a mean difference of {d:.1f})")
            continue
        os.makedirs(os.path.dirname(path), exist_ok=True)
        cut.save(path, 'WEBP', quality=82, method=6, exact=True)
    if '--check' in sys.argv[1:]:
        print('\n'.join(wrong) if wrong else f"Every one of {n} emblems is its cut")
        sys.exit(1 if wrong else 0)
    print(f"Cut {n} emblems")


if __name__ == '__main__':
    main()

#!/usr/bin/env python3
"""Cuts the library's nine emblems out of the owner's sheet (assets/emblems.png; see data/paintings/library.json).

  python3 scripts/library-emblems.py           cut every emblem and write its copy
  python3 scripts/library-emblems.py --check   cut afresh in memory and say where a copy is not that cut

The sheet is three by three engravings on parchment with thin dark rules between the cells, as the sheets of player
characters of 29 November are: its cells are found by their rules (scripts/pc-portraits.py's Ruled). Each cell is the
emblem of one of the encyclopedia's top groups (Planes, Wonders, Gods, Magic, Perks and achievements, Callings, Lives
and professions, Animals, Plants), written whole as WebP under web/reader/paintings/library, at the size the page
draws it twice over. Needs Pillow. A development aid and the images lane's check (test/library-emblems-images): the
game reads the copies and the manifest, never the sheet.
"""
import importlib.util, json, os, sys
from PIL import Image

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
MANIFEST = os.path.join(ROOT, 'data/paintings/library.json')
OUT = os.path.join(ROOT, 'web/reader')
SIDE = 256
spec = importlib.util.spec_from_file_location('pc_portraits', os.path.join(ROOT, 'scripts/pc-portraits.py'))
pcs = importlib.util.module_from_spec(spec)
spec.loader.exec_module(pcs)


def cuts(manifest):
    image = pcs.sheet(os.path.join(ROOT, 'assets', manifest['source']))
    cells = pcs.Ruled.openings(image)
    for g in manifest['groups']:
        x0, y0, x1, y1 = cells[tuple(g['cell'])]
        s = min(x1 - x0, y1 - y0)
        a, b = x0 + (x1 - x0 - s) // 2, y0 + (y1 - y0 - s) // 2
        yield g, image.crop((a, b, a + s, b + s)).resize((SIDE, SIDE), Image.LANCZOS)


def main():
    manifest = json.load(open(MANIFEST))
    wrong = []
    for g, cut in cuts(manifest):
        path = os.path.join(OUT, g['file'])
        if '--check' in sys.argv[1:]:
            if not os.path.exists(path):
                wrong.append(f"{g['id']}: no copy at {g['file']}")
            elif (d := pcs.difference(Image.open(path), cut)) > pcs.TOLERANCE:
                wrong.append(f"{g['id']}: {g['file']} is not its cut (a mean difference of {d:.1f})")
            continue
        os.makedirs(os.path.dirname(path), exist_ok=True)
        cut.save(path, 'WEBP', quality=82, method=6)
    if '--check' in sys.argv[1:]:
        print('\n'.join(wrong) if wrong else f"Every one of {len(manifest['groups'])} emblems is its cut")
        sys.exit(1 if wrong else 0)
    print(f"Cut {len(manifest['groups'])} emblems")


if __name__ == '__main__':
    main()

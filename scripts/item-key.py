#!/usr/bin/env python3
"""Keys the item plates off their warm parchment (the owner, 4 December: the plates' bright ground forced the
backstage's parchment to be bright to match, and that clashed with the dark glass of play; OR-7510).

  python3 scripts/item-key.py [set ...]        (default: arms armour gear consumables valuables gems plants)
  python3 scripts/item-key.py --sheet DIR      also writes before/after contact sheets into DIR
  python3 scripts/item-key.py --check          every served plate has alpha and clear corners

Each plate is cut again from its sheet by the box its manifest keeps (data/paintings/<set>.json's crop, written by
scripts/animal-portraits.py), keyed, and written over the copies the game serves (its file and large), WebP with an
alpha channel. The sheets in assets/ are the originals and are never touched. Needs Pillow only.

The keying, pixel by pixel, against the cell's own parchment P (what its edges mostly are):
  - a pixel that is P made darker, each channel by nearly the same part (c = (1 - a) P), is ground or its drop
    shadow: black, at alpha a (none where a is small). A shadow is neutral, never an orange smear;
  - anything else is the thing, opaque: a grey highlight on metal is not P darkened, so it is never speckled away;
  - a shadow is at most SHADOW dark: darker than that, a consistent pixel is line-work or dark leather, kept whole;
  - the sheet's thin rules are painted over with P at the cut, before keying;
  - of what is left, the piece that is most of the thing near the middle is kept (not a neighbour's sliver).
"""
import importlib.util, json, os, sys
from collections import deque
from multiprocessing import Pool
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageStat

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
OUT = os.path.join(ROOT, 'web/reader')
SETS = ['arms', 'armour', 'gear', 'consumables', 'valuables', 'gems', 'plants']
SHEETS = {'valuables': 'junk', 'arms': 'weapons', 'armour': 'armor'}
SIZES = {'file': 320, 'large': 640}
# How much less and more saturated than P a pixel of its hue may be and still be ground or shadow; under what alpha it is bare ground;
# how dark a shadow may be; how much of a line must be darker than P for it to be a rule.
TRAPPED = 0.6
# Things painted in the parchment's own pale, warm colours (chalk, soap, wax, linen, a quill, vellum), looked at in
# the contact sheets and fixed by hand: their shaded sides are the hue of a shadow on the ground, so they keep only a
# faint shadow, lest the shading be keyed out as one.
PALE = {i: 0.1 for i in ('chalk', 'soap', 'candle', 'canvas', 'quill', 'vellum', 'sandbag', 'bandages', 'tunic',
                                  'dragons_tooth', 'kraken_claw', 'opalescent_skull', 'cloth_tunic', 'broken_flute',
                                  'unusual_seashell', 'faded_map')}
# Of those, the ones keyed hollow, filled to their outline's hull.
FILLED = {'vellum', 'soap', 'canvas', 'faded_map'}
# Every stone is a rough and a cut one, a near-convex heap: all filled to their hull (moonstone, the quartzes and
# rose quartz had been keyed hollow).
FILLED_SETS = {'gems'}
# Pale stones whose own colour is the parchment's: their whole hull is kept, a wedge of shadow and all.
HULLED = {'moonstone', 'quartz', 'rose_quartz', 'smoky_quartz', 'pyrite', 'citrine', 'vellum', 'soap', 'canvas',
          'faded_map'}
LOOSE, WARMER, BARE, SHADOW, RULE = 0.18, 0.16, 0.08, 0.55, 0.55
spec = importlib.util.spec_from_file_location('pc', os.path.join(ROOT, 'scripts/pc-portraits.py'))
pc = importlib.util.module_from_spec(spec); spec.loader.exec_module(pc)


def paper(cell):
    w, h = cell.size
    band = Image.new('L', cell.size, 0)
    band.paste(255, (0, 0, w, 14)); band.paste(255, (0, h - 14, w, h))
    band.paste(255, (0, 0, 14, h)); band.paste(255, (w - 14, 0, w, h))
    return tuple(int(v) for v in ImageStat.Stat(cell, band).median)


def unruled(cell, p):
    """The cell with the sheet's thin rules painted over: a row or column near an edge most of which is darker than
    the parchment, and its neighbours."""
    w, h = cell.size
    px = cell.load()
    dark = lambda c: sum(c) < sum(p) - 60
    draw = ImageDraw.Draw(cell)
    for x in list(range(0, 24)) + list(range(w - 24, w)):
        if sum(dark(px[x, y]) for y in range(0, h, 2)) / len(range(0, h, 2)) > RULE:
            draw.rectangle((x - 2, 0, x + 2, h), fill=p)
    for y in list(range(0, 24)) + list(range(h - 24, h)):
        if sum(dark(px[x, y]) for x in range(0, w, 2)) / len(range(0, w, 2)) > RULE:
            draw.rectangle((0, y - 2, w, y + 2), fill=p)
    return cell


def key(cell, p, shadow=SHADOW):
    """Ground and shadow are P's warm hue at about P's saturation (its grain and its shadows a little more), not
    darker than a shadow is: those go black at the alpha of how much darker than P they are. A grey, a wood, a gilt
    (much more saturated) or anything darker is the thing, opaque."""
    pr, pg, pb = p
    lp, sp = (pr + pg + pb) / 3, (pr - pb) / max(pr, 1)
    data = list(cell.get_flattened_data())
    ground = []
    for r, g, b in data:
        s = (r - b) / max(r, 1)
        lum = (r + g + b) / 3
        # A shadow is the parchment darkened, as saturated or more; a paler, greyer warm pixel is ground only if
        # nearly as light as it (a chalk's shaded side, a soap's, a quill's, is the thing).
        ground.append(r >= g >= b and sp - LOOSE <= s <= sp + WARMER and lum >= (1 - shadow) * lp
                      and (s >= sp - 0.04 or lum >= 0.92 * lp))
    # Only ground reached from the cell's edge through ground is keyed: a warm-tinted blade inside its own outline
    # is the thing, however like the parchment it is.
    w, h = cell.size
    mask = Image.new('L', cell.size)
    mask.putdata([255 if g else 0 for g in ground])
    for x in range(0, w, 3):
        for y in (0, h - 1):
            if mask.getpixel((x, y)) == 255: ImageDraw.floodfill(mask, (x, y), 128)
    for y in range(0, h, 3):
        for x in (0, w - 1):
            if mask.getpixel((x, y)) == 255: ImageDraw.floodfill(mask, (x, y), 128)
    # Ground trapped inside the line-work (a bow's string, a chain's links): a region the edge does not reach is
    # keyed too where most of it is the parchment itself, close in hue and light (a blade's tinted steel is not).
    tight = [abs((r - b) / max(r, 1) - sp) < 0.06 and abs((r + g + b) / 3 - lp) < 0.1 * lp for r, g, b in data]
    flat = list(mask.get_flattened_data())
    for i in range(len(flat)):
        if flat[i] != 255:
            continue
        region, todo = [], deque([i])
        flat[i] = 2
        while todo:
            j = todo.popleft()
            region.append(j)
            x = j % w
            for n in ((j - 1) if x > 0 else -1, (j + 1) if x < w - 1 else -1, j - w, j + w):
                if 0 <= n < len(flat) and flat[n] == 255:
                    flat[n] = 2
                    todo.append(n)
        keyed_in = len(region) > 60 and sum(tight[j] for j in region) / len(region) > TRAPPED
        for j in region:
            flat[j] = 128 if keyed_in else 1
    mask.putdata(flat)
    out = []
    for (r, g, b), m in zip(data, mask.get_flattened_data()):
        if m == 128:
            a = max(0.0, 1 - (r + g + b) / 3 / lp)
            out.append((0, 0, 0, 0 if a < BARE else int(255 * min(1.0, (a - BARE) / (1 - BARE) * 1.4))))
        else:
            out.append((r, g, b, 255))
    keyed = Image.new('RGBA', cell.size)
    keyed.putdata(out)
    return keyed


def kept(keyed):
    """Alpha only within the piece that is most of the thing near the middle (as animal-portraits.py's isolate)."""
    w, h = keyed.size
    solid = keyed.getchannel('A').point(lambda v: 255 if v > 200 else 0)
    s = 4
    small = solid.resize((w // s, h // s), Image.BOX).point(lambda v: 255 if v > 40 else 0).filter(ImageFilter.MaxFilter(5))
    sw, sh = small.size
    px, seen, pieces = small.load(), set(), []
    for y in range(sh):
        for x in range(sw):
            if px[x, y] and (x, y) not in seen:
                piece, todo = [], deque([(x, y)])
                seen.add((x, y))
                while todo:
                    a, b = todo.popleft()
                    piece.append((a, b))
                    for c, d in ((a + 1, b), (a - 1, b), (a, b + 1), (a, b - 1)):
                        if 0 <= c < sw and 0 <= d < sh and px[c, d] and (c, d) not in seen:
                            seen.add((c, d)); todo.append((c, d))
                mx, my = sum(q[0] for q in piece) / len(piece), sum(q[1] for q in piece) / len(piece)
                off = ((mx - sw / 2) ** 2 + (my - sh / 2) ** 2) ** 0.5 / (min(sw, sh) / 2)
                weight = len(piece) * max(0.05, 1 - off)
                pieces.append((weight, piece))
    # The heaviest piece, and any other of at least a quarter its weight (a pair of dowsing rods, three caltrops).
    top = max((w_ for w_, _ in pieces), default=0)
    mask = Image.new('L', small.size, 0)
    mp = mask.load()
    for w_, piece in pieces:
        if w_ >= top / 4:
            for a, b in piece:
                mp[a, b] = 255
    # Wide enough to keep the thing's drop shadow, which sits a little out from it.
    mask = mask.resize((w, h), Image.NEAREST).filter(ImageFilter.MaxFilter(31)).filter(ImageFilter.GaussianBlur(4))
    keyed.putalpha(ImageChops.multiply(keyed.getchannel('A'), mask))
    return keyed


def filled(keyed, cell, whole_hull=False):
    """A thing of the parchment's own colour (a sheet of vellum, a cake of soap) is keyed hollow: it is filled to its
    outline's convex hull, the cut's own pixels put back within it."""
    # Eroded first, so that a stray speck or a wisp of shadow does not draw the hull out into a wedge of parchment.
    solid = keyed.getchannel('A').point(lambda v: 255 if v > 128 else 0).filter(ImageFilter.MinFilter(11))
    w, h = solid.size
    sp = solid.load()
    pts = sorted({(x, y) for y in range(0, h, 2) for x in range(0, w, 2) if sp[x, y]})
    def cross(o, a, b): return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
    hull = []
    for seq in (pts, pts[::-1]):
        part = []
        for q in seq:
            while len(part) >= 2 and cross(part[-2], part[-1], q) <= 0:
                part.pop()
            part.append(q)
        hull += part[:-1]
    inside = Image.new('L', solid.size, 0)
    ImageDraw.Draw(inside).polygon(hull, fill=255)
    inside = ImageChops.multiply(inside.filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(1.5)),
                                 Image.new('L', solid.size, 255))
    # Within the hull, the parchment itself (its hue and light) stays keyed: the hull spans a shadow's wedge.
    pr, pg, pb = paper(cell)
    lp, spp = (pr + pg + pb) / 3, (pr - pb) / max(pr, 1)
    bare = Image.new('L', cell.size)
    bare.putdata([0 if r >= g >= b and abs((r - b) / max(r, 1) - spp) < 0.08 and (r + g + b) / 3 < 1.06 * lp else 255
                  for r, g, b in cell.get_flattened_data()])
    whole = cell.convert('RGBA')
    whole.putalpha(inside if whole_hull else
                   ImageChops.multiply(inside, bare.filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.MinFilter(3))))
    keyed.alpha_composite(whole)
    return keyed


def squared(keyed):
    box = keyed.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox() or (0, 0, *keyed.size)
    w, h = box[2] - box[0], box[3] - box[1]
    side = int(max(w, h) * 1.08)
    out = Image.new('RGBA', (side, side), (0, 0, 0, 0))
    out.paste(keyed.crop(box), ((side - w) // 2, (side - h) // 2))
    return out


def one(job):
    s, p = job
    sheet = pc.sheet(os.path.join(ROOT, 'assets', SHEETS.get(s, s), p['source']))
    cell = sheet.crop(tuple(p['crop'])).convert('RGB')
    ground = paper(cell)
    keyed = key(unruled(cell, ground), ground, PALE.get(p['id'], SHADOW))
    # A botanical plate is cut between its rules, and its details (a seed, a petal) are small pieces of it: all kept.
    keyed = keyed if s == 'plants' else kept(keyed)
    plate = squared(filled(keyed, cell, p['id'] in HULLED) if p['id'] in FILLED or s in FILLED_SETS else keyed)
    for k, size in SIZES.items():
        path = os.path.join(OUT, p[k])
        os.makedirs(os.path.dirname(path), exist_ok=True)
        plate.resize((size, size), Image.LANCZOS).save(path, 'WEBP', quality=80, alpha_quality=50, method=6)
    return s, p['id'], p['file'], cell


def check():
    """Every served plate has an alpha channel and its corners are clear (test/item-keyed-images): a line for each that
    has not, and a nonzero exit."""
    bad = []
    for s in SETS:
        for p in json.load(open(os.path.join(ROOT, f'data/paintings/{s}.json')))['portraits']:
            for k in SIZES:
                im = Image.open(os.path.join(OUT, p[k]))
                if im.mode != 'RGBA':
                    bad.append(f'{p[k]}: {im.mode}, no alpha'); continue
                w, h = im.size
                if any(im.getpixel(xy)[3] > 8 for xy in ((1, 1), (w - 2, 1), (1, h - 2), (w - 2, h - 2))):
                    bad.append(f'{p[k]}: a corner not clear')
    print('\n'.join(bad) or 'Every plate keyed')
    sys.exit(1 if bad else 0)


def main():
    args = sys.argv[1:]
    if args == ['--check']:
        return check()
    sheet_dir = None
    if '--sheet' in args:
        i = args.index('--sheet'); sheet_dir = args[i + 1]; del args[i:i + 2]
    sets = args or SETS
    jobs = [(s, p) for s in sets for p in json.load(open(os.path.join(ROOT, f'data/paintings/{s}.json')))['portraits']]
    with Pool(8) as pool:
        done = pool.map(one, jobs)
    print(f'Keyed {len(done)} plates')
    if sheet_dir:
        contact(done, sheet_dir)


def contact(done, into):
    """For each set, every plate: its cut before, then keyed on the dark glass and on the backstage's parchment."""
    os.makedirs(into, exist_ok=True)
    grounds = [(16, 17, 22), (236, 222, 196), (58, 52, 46)]
    t = 128
    for s in sorted({d[0] for d in done}):
        rows = [d for d in done if d[0] == s]
        cols = 3
        sheet = Image.new('RGB', (cols * t * 4, ((len(rows) + cols - 1) // cols) * (t + 14)), (40, 40, 40))
        draw = ImageDraw.Draw(sheet)
        for n, (_, id_, f, cell) in enumerate(rows):
            x, y = (n % cols) * t * 4, (n // cols) * (t + 14)
            before = cell.copy(); before.thumbnail((t, t))
            sheet.paste(before, (x, y))
            plate = Image.open(os.path.join(OUT, f)).convert('RGBA').resize((t, t), Image.LANCZOS)
            for g, ground in enumerate(grounds):
                tile = Image.new('RGBA', (t, t), ground + (255,))
                tile.alpha_composite(plate)
                sheet.paste(tile.convert('RGB'), (x + t * (g + 1), y))
            draw.text((x + 2, y + t), id_, fill=(220, 220, 220))
        sheet.save(os.path.join(into, f'items-{s}.png'))


if __name__ == '__main__':
    main()

#!/usr/bin/env python3
"""Cuts each sitter of the talk page (assets/sittings/*.png) out of the black field they were painted on (OR-8556).

  python3 scripts/sitters-cut.py            cut every sitter whose copy is missing, writing its WebP
  python3 scripts/sitters-cut.py --all      cut every one afresh
  python3 scripts/sitters-cut.py --check    say where a copy is missing, or lets its sitter's own dark through
  python3 scripts/sitters-cut.py smith      only the sitters named

The field is the black joined to the picture's top and sides, and black cloth is not quite black: at the picture's own
size a field's brightest channel is 0 or 1, a black silk cloak's mostly 5 to 12. So the field is what stands at or under
FIELD there, let through only where it is joined to the edge; gaps narrower than a fold are closed first, so that it
never runs in along a crease. Two were painted on a ground a little lit, and are cut at a level of their own (LIT).

Some want more, each found by looking (27 December), and are cut at the field's own level, 1, where the least paint is
known from it (but music's, whose field is grained): a black cap, a hat, dark hair or a steel shoulder that the slow
fade below had eaten into is kept to its outline (WHOLE); ringlets and a ribbon thinner than a fold are kept by where
there is paint (CURLS); and the ground shut in between an arm and the body, or a face and the hand it leans on, is let
through as the rest is (GAPS).

No edge is a step (the owner, 28 December: "jagged/gross doesn't meet the aesthetic bar"). The outline is drawn as one
smooth line and fades inward, over a few pixels where there is paint and slowly where the paint is itself black, a
curl's shade or a hat's; hair and lace that catch the light beyond it are kept by their own light; and a little of the
painter's own dark stays about the sitter and thins into the place (DARK), as the light falls off in the picture. The
copy is as large as the sitting, under web/reader/paintings/cut, by the sitter's id (data/paintings/sources.json).

A development aid and the images lane's check (test/sitters-cut-images): the game reads the copies. Needs Pillow, numpy.
"""
import glob, json, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
SITTINGS = os.path.join(ROOT, 'assets/sittings')
OUT = os.path.join(ROOT, 'web/reader/paintings/cut')
FIELD, REACH, DARK, GAP = 4, 7, .62, 225
STEP = 90
WHOLE = set('''athena bradamante courtier faith galahad green-knight hades hector hermes justice lady-of-the-lake lancelot
    mercy morgan princess prudence temperance tristan wisdom'''.split())
CURLS = set('hope music'.split())
GAPS = set('''artemis atalanta cassandra courtier lady-in-waiting lady-of-the-lake lancelot lover music
    percival princess'''.split())
LIT = {'listener': 14, 'persuader': 10,
    **{n: 1 for n in (WHOLE | CURLS | GAPS | {'arthur', 'persephone'}) - {'music'}}}

def disc(on, r):
    """Every point within r of one that is on, a row's shift at a time."""
    out = on.copy(); h, w = on.shape; run = np.zeros((h, w + 1), int); run[:, 1:] = np.cumsum(on, 1)
    for dy in range(-r, r + 1):
        dx = int((r * r - dy * dy) ** 0.5)
        lo, hi = np.maximum(np.arange(w) - dx, 0), np.minimum(np.arange(w) + dx + 1, w)
        near = (run[:, hi] - run[:, lo]) > 0
        if dy >= 0: out[dy:] |= near[:h - dy]
        else: out[:dy] |= near[-dy:]
    return out

def field(big, level):
    """Where the black joined to the picture's top and sides is, at half its size."""
    lit = Image.fromarray(((np.array(big).max(2) > level) * 255).astype('uint8'))
    half = lit.resize((big.width // 2, big.height // 2), Image.BOX).point(lambda v: 255 if v > 60 else 0)
    half = half.filter(ImageFilter.MedianFilter(5))
    # Closed by a disc, on a sheet wider than the picture, so that no square step is left at a neck or at the foot.
    wide = np.pad(np.array(half) > 0, REACH + 1)
    wide = ~disc(~disc(wide, REACH), REACH)
    half = Image.fromarray((wide[REACH + 1:-REACH - 1, REACH + 1:-REACH - 1] * 255).astype('uint8'))
    w, h = half.size
    # A border of the field all round but at the foot, which is the sitter's own: the dark there is a skirt, not a gap.
    pad = Image.new('L', (w + 2, h + 2), 0); pad.paste(half, (1, 1))
    ImageDraw.Draw(pad).line([(0, h + 1), (w + 2, h + 1)], fill=255)
    ImageDraw.floodfill(pad, (0, 0), 128, thresh=0)
    # What is not joined to the sitter, a speck of light or a mark in a corner, is the field's.
    form = Image.fromarray(((np.array(pad)[1:-1, 1:-1] != 128) * 255).astype('uint8')).copy()
    ImageDraw.floodfill(form, (w // 2, h * 3 // 5), 128, thresh=0)
    return np.array(form) != 128

def gaps(big, level):
    """Where the ground is shut in by the sitter, at half its size: black through and through, of some size, joined to no edge."""
    lit = Image.fromarray(((np.array(big).max(2) <= level) * 255).astype('uint8'))
    half = lit.resize((big.width // 2, big.height // 2), Image.BOX).point(lambda v: 255 if v > 200 else 0)
    w, h = half.size
    pad = Image.new('L', (w + 2, h + 2), 255); pad.paste(half, (1, 1))
    ImageDraw.Draw(pad).line([(0, h + 1), (w + 2, h + 1)], fill=0)
    ImageDraw.floodfill(pad, (0, 0), 128, thresh=0)
    out = np.zeros((h + 2, w + 2), bool)
    core = np.array(pad.point(lambda v: 255 if v == 255 else 0).filter(ImageFilter.MinFilter(5))) > 0
    while core.any():
        y, x = np.unravel_index(np.argmax(core), core.shape)
        ImageDraw.floodfill(pad, (int(x), int(y)), 100, thresh=0)
        one = np.array(pad) == 100; pad = pad.point(lambda v: 0 if v == 100 else v); core &= ~one
        if one.sum() > GAP: out |= one
    return out[1:-1, 1:-1]

def blur(a, r):
    return np.array(Image.fromarray((a.clip(0, 1) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(r))) / 255.0

def ramp(a, lo, hi):
    t = ((a - lo) / (hi - lo)).clip(0, 1); return t * t * (3 - 2 * t)

def cut(name):
    big = Image.open(os.path.join(SITTINGS, name + '.png')).convert('RGB'); level = LIT.get(name, FIELD); p = 90
    ground = field(big, level) | gaps(big, level) if name in GAPS else field(big, level)
    solid = Image.fromarray((~ground * 255).astype('uint8')).resize(big.size, Image.BICUBIC)
    # On a sheet wider than the picture, its edges carried on, so that no blur lifts the foot or a sleeve at the side.
    paint = np.pad(np.array(big).astype(float), ((p, p), (p, p), (0, 0)), mode='edge'); lit = paint.max(2)
    form = (blur(np.pad(np.array(solid) / 255.0, p, mode='edge'), 7) > .5).astype(float)
    # Over a few pixels inward where there is paint; where the paint is black itself, over some thirty.
    seen = ramp(blur(lit / 255, 3) * 255, level + 8, level + 38)
    tight, slow = ramp(blur(form, 4), .5, .98), ramp(blur(form, 6), .42, 1) if name in WHOLE else ramp(blur(form, 13), .52, 1)
    body = seen * tight + (1 - seen) * (slow if name in WHOLE else np.minimum(tight, slow))
    # A hollow near the outline, between a loose curl and the cheek, closed with the folds above, is the field still.
    field_in = 1 - ramp(blur(lit.clip(0, 31) / 31, 4) * 31, .3 * level, .9 * level)
    body = body * (1 - field_in * (1 - ramp(blur(form, 26), .78, .97)))
    wisp = ((lit - level - 8) / 70).clip(0, 1) * ramp(blur(form, 14), .04, .35)
    if name in CURLS:
        wisp = np.maximum(wisp, ramp(blur((lit > 5).astype(float), 2.6), .25, .85) * ramp(blur(form, 14), .04, .35))
    own = np.maximum(body, wisp)
    laid = np.minimum(np.minimum(255, paint * 1.6), paint / np.where(body >= wisp, 1, wisp).clip(.02, 1)[..., None])
    alpha = own + (1 - own) * DARK * ramp(blur(form, 44), .02, .75)
    out = np.dstack([laid * (own / alpha.clip(1e-3))[..., None], alpha * 255])[p:-p, p:-p].clip(0, 255).astype('uint8')
    return Image.fromarray(out, 'RGBA'), float((alpha[p:-p, p:-p] < .03).mean())

def names(): return sorted(os.path.basename(f)[:-4] for f in glob.glob(os.path.join(SITTINGS, '*.png')))
def ids():
    """Each sitting's id by its file's name, which may be spelled another way."""
    with open(os.path.join(ROOT, 'data/paintings/sources.json')) as f: known = json.load(f)['sources']
    return {os.path.basename(s['path'])[:-4]: i for i, s in known.items() if s['path'].startswith('assets/sittings/')}
IDS = ids()
def copy(name): return os.path.join(OUT, IDS.get(name, f'sitting-{name}') + '.webp')

def main(args):
    asked = [a for a in args if not a.startswith('--')] or names(); bad = 0
    if '--check' in args:
        for n in asked:
            if not os.path.exists(copy(n)): print(f'{n}: no copy'); bad += 1; continue
            im = np.array(Image.open(copy(n)).convert('RGBA')).astype(int); alpha, share = im[..., 3], (im[..., 3] < 8).mean()
            # Between a fifth and seven tenths of a sitting is clear: less, and the field was not lifted; more, and the
            # sitter's own black went with it.
            if not 0.2 < share < 0.7: print(f'{n}: {share:.0%} let through'); bad += 1
            # Where the paint is dark no edge is a step: from one point to the next the sitter fades by a third at most (a hard
            # mask of the same sitters steps by over half: 137 and more in 255, where these are under 75).
            dark = im[..., :3].max(2) < 24
            step = max((abs(np.diff(alpha, axis=x)) * (dark[1:] & dark[:-1] if x == 0 else dark[:, 1:] & dark[:, :-1])).max()
                for x in (0, 1))
            if step > STEP: print(f'{n}: an edge of {step} in 255'); bad += 1
        if not bad and len(asked) == len(names()): print('Every sitter cut')
        return 1 if bad else 0
    os.makedirs(OUT, exist_ok=True)
    for n in asked:
        if os.path.exists(copy(n)) and '--all' not in args and n not in args: continue
        im, share = cut(n); im.save(copy(n), 'WEBP', quality=86, alpha_quality=100, method=6)
        print(f'{n}: {share:.0%} field, {os.path.getsize(copy(n)) // 1024} KB')
    return 0

if __name__ == '__main__': sys.exit(main(sys.argv[1:]))

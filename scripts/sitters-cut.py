#!/usr/bin/env python3
"""Cuts each sitter of the talk page (assets/sittings/*.png) out of the black field they were painted on (OR-8556).

  python3 scripts/sitters-cut.py            cut every sitter whose copy is missing, writing its WebP
  python3 scripts/sitters-cut.py --all      cut every one afresh
  python3 scripts/sitters-cut.py --check    say where a copy is missing, or lets its sitter's own dark through
  python3 scripts/sitters-cut.py smith      only the sitters named
  python3 scripts/sitters-cut.py --measure  write where the paint of every copy is (data/paintings/paint.json)

The field is the black joined to the picture's top and sides, and black cloth is not quite black: at the picture's own
size a field's brightest channel is 0 or 1, a black silk cloak's mostly 5 to 12. So the field is what stands at or under
FIELD there, let through only where it is joined to the edge; gaps narrower than a fold are closed first, so that it
never runs in along a crease. Two were painted on a ground a little lit, and are cut at a level of their own (LIT).

Some want more, each found by looking (27 December), and are cut at the field's own level, 1, where the least paint is
known from it (but music's, whose field is grained): a black cap, a hat, dark hair or a steel shoulder that the slow
fade below had eaten into is kept to its outline (WHOLE); ringlets and a ribbon thinner than a fold are kept by where
there is paint (CURLS); a bowstring is kept by its light, however far it stands from the sitter (LINES); a few were
painted with an edge of single points, notched like a saw, and have it softened (RAGGED); and the ground shut in between
an arm and the body, or a face and the hand it leans on, is let through as the rest is (GAPS).

Some of the sittings of 28 December stand on a ground lit all over, a wall and a floor, darker in places than their own
cloth, and no level tells the two apart. Those are cut by a matte (assets/mattes, one grey picture a sitter, white where
the sitter is), read once from the painting by BiRefNet's general model (swin-tiny, MIT, onnx, 1024 points a side) and
kept, so that nothing here needs the model: a sitter who has a matte is cut by it, and it may be painted over by hand,
as Dike's scales, Lachesis's thread, and the stem and the dark behind the head in Beauty's were.

Eighteen of the same day are whole figures, painted from further off than the rest, so that on the page a face is no
larger than a thumb's nail. What is shown of them is the part of the picture that brings them to the others' distance:
its left and top edge and how much of the picture it is, in hundredths, looked at one by one (near, in
data/paintings/seen.json). The cut-out is of that part, and so is the game's copy (scripts/bg-import.ts asks for it by
--nearer <name>).

No edge is a step (the owner, 28 December: "jagged/gross doesn't meet the aesthetic bar"). The outline is drawn as one
smooth line and fades inward, over a few pixels where there is paint and slowly where the paint is itself black, a
curl's shade or a hat's; hair and lace that catch the light beyond it are kept by their own light; and a little of the
painter's own dark stays about the sitter and thins into the place (DARK), as the light falls off in the picture. The
copy is as large as the sitting, under web/reader/paintings/cut, by the sitter's id (data/paintings/sources.json).

A page sets a sitter by the paint and never by the picture's frame (DR-548), so where it is is measured from each copy
once: its left, crown, right and foot, how wide the picture is for its height, and how much of the left and of the right
side of the picture is cut straight through paint, all in thousandths. Cutting writes it again.

A development aid and the images lane's check (test/sitters-cut-images): the game reads the copies. Needs Pillow, numpy.
"""
import glob, json, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
SITTINGS = os.path.join(ROOT, 'assets/sittings')
MATTES = os.path.join(ROOT, 'assets/mattes')
OUT = os.path.join(ROOT, 'web/reader/paintings/cut')
FIELD, REACH, DARK, GAP = 4, 7, .62, 225
STEP = 90
WHOLE = set('''athena bradamante courtier faith galahad green-knight hades hector hermes justice lady-of-the-lake lancelot
    mercy morgan princess prudence temperance tristan wisdom'''.split())
CURLS = set('archer hope music'.split())
LINES = set('archer minstrel paris puppeteer'.split())
GAPS = set('''archer artemis atalanta balladeer bard bianca comedienne cook courtier dancer diotima halberdier imogen
    jester lady-in-waiting lady-of-the-lake lancelot lancer lover minstrel music paris percival perdita pikeman princess
    puppeteer regan sappho sentry speaker troubadour'''.split())
RAGGED = set('andromache archer comedienne halberdier lancer mime pikeman portia'.split())
LIT = {'listener': 14, 'persuader': 10,
    **{n: 1 for n in (WHOLE | CURLS | LINES | GAPS | {'arthur', 'persephone'}) - {'music'}}}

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
    # What is not joined to the sitter, a speck of light or a mark in a corner, is the field's: the sitter is the most of
    # what stands on it, looked for from the middle out, since one who sits to a side is not at the middle.
    form = Image.fromarray(((np.array(pad)[1:-1, 1:-1] != 128) * 255).astype('uint8')).copy()
    for x in (w // 2, w // 3, w * 2 // 3, w // 5, w * 4 // 5):
        if form.getpixel((x, h * 3 // 5)) != 255: continue
        ImageDraw.floodfill(form, (x, h * 3 // 5), 128, thresh=0)
        if (np.array(form) == 128).mean() > .1: break
        form = form.point(lambda v: 0 if v == 128 else v)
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

def halo(own, solid, r=44):
    """How much of the picture's own dark stays about the sitter, and the sitter on it."""
    return own + (1 - own) * DARK * ramp(blur(solid, r), .02, .75)

def matted(big, matte):
    """The sitter by a matte: where it is part ground at the outline, the ground's colour is taken out of the paint again."""
    p = 90; where = np.pad(np.array(matte.convert('L').resize(big.size, Image.BICUBIC)) / 255.0, p, mode='edge')
    paint = np.pad(np.array(big).astype(float), ((p, p), (p, p), (0, 0)), mode='edge')
    own = ramp(blur(where, 1.2), .12, .96); ground = np.median(paint[where < .02], axis=0)
    # Where the paint at the outline is as dark as the ground, the fade is a longer one, as a black cloak's is; what is
    # thin, a thread or a chain, keeps to itself.
    dark = 1 - ramp(blur(paint.max(2) / 255, 3) * 255, 18, 48); thin = blur(where, 9) < .5
    own = np.where(thin, blur(own, 1.9), own * (1 - dark) + np.minimum(own, ramp(blur(where, 3.2), .3, .98)) * dark)
    own = own * (1 - dark) + blur(own, 1) * dark
    laid = ((paint - (1 - own[..., None]) * ground) / own.clip(.05, 1)[..., None]).clip(0, 255)
    return laid, own, halo(own, where), p

def nearer(name, picture):
    """The part of a picture that is shown of the sitter: all of it, but where they were painted from further off."""
    near = SEEN.get(IDS.get(name, f'sitting-{name}'), {}).get('near')
    if not near: return picture
    left, top, share = (v / 100 for v in near); w, h = picture.size
    return picture.crop([round(v) for v in (left * w, top * h, (left + share) * w, (top + share) * h)])

def cut(name):
    big = nearer(name, Image.open(os.path.join(SITTINGS, name + '.png')).convert('RGB'))
    kept = os.path.join(MATTES, name + '.png')
    laid, own, alpha, p = matted(big, nearer(name, Image.open(kept))) if os.path.exists(kept) else lifted(name, big)
    out = np.dstack([laid * (own / alpha.clip(1e-3))[..., None], alpha * 255])[p:-p, p:-p].clip(0, 255)
    out[..., 3] = eased(out)
    return Image.fromarray(out.astype('uint8'), 'RGBA'), float((alpha[p:-p, p:-p] < .03).mean())

def step(out, x):
    """How far a cut-out fades from one point to the next, down (0) or across (1), where the paint is dark at both."""
    dark = out[..., :3].max(2) < 24; both = dark[1:] & dark[:-1] if x == 0 else dark[:, 1:] & dark[:, :-1]
    return abs(np.diff(out[..., 3].astype(float), axis=x)) * both

def eased(out):
    """The fade made longer just there where it is still a step in the dark: the crease between two fingers."""
    alpha = out[..., 3]
    for _ in range(4):
        hard = np.zeros(alpha.shape); at = np.dstack([out[..., :3], alpha])
        hard[1:] = step(at, 0) > STEP - 6; hard[:, 1:] = np.maximum(hard[:, 1:], step(at, 1) > STEP - 6)
        if not hard.any(): break
        near = (blur(hard, 4) * 60).clip(0, 1); alpha = alpha * (1 - near) + blur(alpha / 255, 1.6) * 255 * near
    return alpha

def lifted(name, big):
    """The sitter by lifting the black field away."""
    level = LIT.get(name, FIELD); p = 90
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
    if name in LINES: wisp = np.maximum(wisp, blur(ramp(blur(lit / 255, .8) * 255, 12, 34), 1.4))
    own = np.maximum(body, wisp)
    laid = np.minimum(np.minimum(255, paint * 1.6), paint / np.where(body >= wisp, 1, wisp).clip(.02, 1)[..., None])
    if name in RAGGED:
        near = blur(form, 3); near = (near * (1 - near) * 5).clip(0, 1); lain = laid * own[..., None] / 255
        lain = lain * (1 - near)[..., None] + np.dstack([blur(lain[..., c], 1.4) for c in range(3)]) * near[..., None]
        own = own * (1 - near) + blur(own, 1.4) * near; laid = (lain / own.clip(.02, 1)[..., None] * 255).clip(0, 255)
    return laid, own, halo(own, form), p

def names(): return sorted(os.path.basename(f)[:-4] for f in glob.glob(os.path.join(SITTINGS, '*.png')))
def ids():
    """Each sitting's id by its file's name, which may be spelled another way."""
    with open(os.path.join(ROOT, 'data/paintings/sources.json')) as f: known = json.load(f)['sources']
    return {os.path.basename(s['path'])[:-4]: i for i, s in known.items() if s['path'].startswith('assets/sittings/')}
IDS = ids()
with open(os.path.join(ROOT, 'data/paintings/seen.json')) as f: SEEN = json.load(f)['paintings']
def copy(name): return os.path.join(OUT, IDS.get(name, f'sitting-{name}') + '.webp')

def crown(on, face):
    """The top of the head, up from the middle of the face, and never a pike's or a halberd's that stands over it."""
    tall, wide = on.shape; y = int(face * tall); head = on[int(y - tall * .04):int(y + tall * .04)].mean(0)
    clear = np.flatnonzero(head < .05); most = np.convolve(head, np.ones(wide // 8), 'same').argmax()
    head[:max(clear[clear < most], default=0)] = 0; head[min(clear[clear > most], default=wide):] = 0
    mid, reach = int((head * np.arange(wide)).sum() / head.sum()), wide // 40
    bare = np.flatnonzero(on[:y, max(0, mid - reach):mid + reach].mean(1) <= .5)
    return bare[-1] + 1 if len(bare) else 0

def painted(im, face):
    """Where a cut-out's paint is, in thousandths: left, crown, right and foot, the picture's width for its height, and
    how much of its left and its right side is cut straight through paint."""
    on = np.array(im.convert('RGBA'))[..., 3] > 140; tall, wide = on.shape
    down, across = (np.flatnonzero(on.mean(x) > .006) for x in (1, 0))
    cuts = [on[:, side].all(1).mean() for side in (slice(2, 8), slice(-8, -2))]
    return [round(1000 * v) for v in (across[0] / wide, crown(on, face) / tall, (across[-1] + 1) / wide, (down[-1] + 1) / tall,
        wide / tall, *cuts)]

def measured():
    rows = {i: painted(Image.open(copy(n)), SEEN[i]['face'] / 100) for n in names() for i in [IDS.get(n, f'sitting-{n}')]}
    return '{\n "about": ' + json.dumps(PAINT_SAID) + ',\n "paint": {\n' + ',\n'.join(
        f'  "{i}": {json.dumps(rows[i])}' for i in sorted(rows)) + '\n }\n}\n'

PAINT = os.path.join(ROOT, 'data/paintings/paint.json')
PAINT_SAID = ('Where the paint is in the cut-out of each sitter of the talk page, measured by scripts/sitters-cut.py '
    '--measure and never by hand: the left, the crown of the head, the right and the foot of the figure, how wide the picture is for '
    'its height, and how much of the picture\'s left side and of its right is cut straight through paint, in '
    'thousandths. A page sets a figure by these (DR-548: Likeness.paint).')

def main(args):
    if args[:1] == ['--nearer']:
        for n in args[1:]:
            nearer(n, Image.open(os.path.join(SITTINGS, n + '.png')).convert('RGB')).save(
                os.path.join(ROOT, 'assets/portraits', IDS.get(n, f'sitting-{n}') + '.jpeg'), quality=92)
        return 0
    if args == ['--measure']:
        with open(PAINT, 'w') as f: f.write(measured())
        return 0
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
            most = max(step(im, x).max() for x in (0, 1))
            if most > STEP: print(f'{n}: an edge of {most:.0f} in 255'); bad += 1
        with open(PAINT) as f:
            if f.read() != measured(): print('The paint is not where it was measured: --measure'); bad += 1
        if not bad and len(asked) == len(names()): print('Every sitter cut')
        return 1 if bad else 0
    os.makedirs(OUT, exist_ok=True)
    for n in asked:
        if os.path.exists(copy(n)) and '--all' not in args and n not in args: continue
        im, share = cut(n); im.save(copy(n), 'WEBP', quality=86, alpha_quality=100, method=6)
        print(f'{n}: {share:.0%} field, {os.path.getsize(copy(n)) // 1024} KB')
    return main(['--measure'])

if __name__ == '__main__': sys.exit(main(sys.argv[1:]))

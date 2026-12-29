#!/usr/bin/env python3
"""The company's figures (DR-487): each sitter who could be of a company, brought to one distance, so that any six of
them stand side by side as one picture. From the cut-out (scripts/sitters-cut.py) a smaller copy is made with the head
of one size, the face at one height and in the middle: web/reader/paintings/figure/sitting-<id>.webp, 480 by 520, its
foot always full, so that nobody floats.

  python3 scripts/sitters-figures.py [--all] [<id> ...]     those not yet made, or all, or these
  python3 scripts/sitters-figures.py --check                every one there, its face where the page looks for it
"""
import json, os, sys
import numpy as np
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
CUT, OUT = (os.path.join(ROOT, 'web/reader/paintings', d) for d in ('cut', 'figure'))
WIDE, TALL = 480, 520
# From the crown to the middle of the face, and how far down the copy the face is (web/reader/company.css holds both).
CROWN, FACE = 78, 150
# How a side that the painting's edge cuts through is let go: from how far under the face, how far in at the shoulder,
# and over how much.
CHIN, SIDE, SOFT = 44, 40, 72
# What the crown says wrongly of the head, by looking: a tall hat makes a head small, a bent or a bare one makes it large.
SIZED = {'earl': 1.35, 'elaine': 1.25, 'gentleman': 1.45, 'homilist': 1.3, 'iseult': 1.27, 'lancelot': 1.27,
    'melancholy': 1.22, 'music': 1.27, 'reader': 1.27, 'time': 1.22, 'tinker': 1.3, 'merlin': 1.1, 'narcissus': 1.15,
    'penelope': 1.12, 'psyche': 1.15, 'rogue': 1.27, 'prudence': 1.18, 'morgan': 1.15, 'humility': 1.08,
    'patience': 1.1, 'professor': 1.08, 'prince': 1.2, 'thinker': 1.08, 'explorer': 1.05, 'galahad': .86,
    'nobleman': .86, 'herald': .92, 'daedalus': .93, 'elder': .94, 'almsman': .92, 'beatrice': .95, 'uncle': .9,
    'skeptic': 1.08, 'persephone': 1.05, 'grace': 1.05, 'lady': 1.05, 'plaintiff': 1.05, 'drover': 1.08,
    'chastity': 1.05, 'poverty': .95, 'odysseus': .95, 'mercy': 1.08, 'lady-of-the-lake': 1.12,
    'guard': 1.18, 'pikeman': 1.22, 'andromache': 1.1, 'captain': 1.08, 'clytemnestra': 1.14, 'electra': 1.14,
    'knight': 1.1, 'orestes': 1.12, 'patroclus': 1.14, 'spy': 1.1, 'surgeon': 1.06, 'swordswoman': 1.06,
    'general': 1.06, 'quartermaster': 1.05, 'antigone': .88, 'alazon': 1.05, 'follower': 1.12, 'ismene': 1.05,
    'archer': 1.05, 'armorer': .94, 'menelaus': .97, 'achilles': .9, 'atropos': 1.2, 'clio': 1.24, 'eunomia': 1.14,
    'megaera': 1.12, 'melpomene': 1.1, 'thalia': 1.07, 'beauty': .92, 'storyteller': .95, 'scout': 1.04,
    'priam': 1.03, 'courage': .97, 'drummer': 1.03, 'helena': .8, 'mime': .74, 'olivia': .68, 'troubadour': .92,
    'sappho': .9, 'hermia': .92, 'minstrel': .92, 'comedienne': .93, 'juliet': .95, 'balladeer': .95, 'lancer': 2.9,
    'dancer': 1.1, 'eiron': 1.08, 'lady-macbeth': 1.06, 'imogen': 1.06, 'isabella': 1.1, 'viola': 1.06, 'hero': 1.08,
    'jester': 1.1, 'portia': 1.05, 'ophelia': 1.05, 'sentry': 1.05, 'halberdier': 1.05, 'bianca': 1.05}

def record(name):
    with open(os.path.join(ROOT, 'data/paintings', name)) as f: return json.load(f)

def figure(who, seen):
    """A sitter's figure at the company's one distance."""
    big = Image.open(os.path.join(CUT, f'sitting-{who}.webp')).convert('RGBA')
    solid = np.array(big)[..., 3] > 140; tall, wide = solid.shape
    face = seen[f'sitting-{who}']['face'] / 100 * tall
    crown = np.where(solid.sum(1) > wide * .03)[0][0]
    # The head's middle across: the weight of what stands about the face, from the brow to the chin, and of nothing that
    # stands apart from it there, a pike's shaft or a dancer's lifted arm.
    head = solid[int((crown + face) / 2):int(face + (face - crown) * .45)].mean(0)
    clear = np.flatnonzero(head < .05); most = np.convolve(head, np.ones(wide // 8), 'same').argmax()
    if head[most] >= .05:
        head[:max(clear[clear < most], default=0)] = 0; head[min(clear[clear > most], default=wide):] = 0
    across = (head * np.arange(wide)).sum() / head.sum()
    # Of one size by the head, and never so small that the foot of the picture is left bare.
    size = max(CROWN / (face - crown) * SIZED.get(who, 1), (TALL - FACE) / (tall - face))
    drawn = big.resize((round(wide * size), round(tall * size)), Image.LANCZOS)
    left, top = round(WIDE / 2 - across * size), round(FACE - face * size)
    out = Image.new('RGBA', (WIDE, TALL), (0, 0, 0, 0))
    out.paste(drawn, (left, top))
    # The sides let go over a few pixels, where a cloak is wider than the copy.
    a = np.array(out).astype(float); x = np.arange(WIDE)
    a[..., 3] *= np.clip(np.minimum(x, WIDE - 1 - x) / 36, 0, 1)[None, :] ** .8
    # A crown near the top of its picture: the dark about it thins away before the picture ends.
    a[..., 3] *= np.clip((np.arange(TALL) - top) / 12, 0, 1)[:, None]
    for from_edge in (x - left, left + drawn.width - 1 - x): let_go(a, from_edge)
    return Image.fromarray(a.round().astype('uint8'), 'RGBA')

def let_go(a, from_edge):
    """Where the painting itself ends within the copy, through a cloak or a sleeve of one who sat to its side, the
    straight cut is let go softly, a little further in at the shoulder than at the foot; the head is left as it is."""
    at = (from_edge >= 2) & (from_edge < 8)
    if at.sum() < 6: return
    # From where it cuts through more than a bow's tip.
    solid = (a[:, at, 3] > 140).any(1); cut = np.where(np.convolve(solid, np.ones(30), 'valid') > 29)[0]
    if not len(cut): return
    top = min(FACE + CHIN, cut[0] - 90); down = np.arange(TALL) - top
    inset = SIDE * (1 - np.clip(down / (TALL - top), 0, 1)) ** 2
    t = np.clip((from_edge[None, :] - inset[:, None]) / SOFT, 0, 1); t = t * t * (3 - 2 * t)
    on = np.clip(down / 80, 0, 1)[:, None]; on = on * on * (3 - 2 * on)
    a[..., 3] *= 1 - on * (1 - t)

def main(args):
    seen, who = record('seen.json')['paintings'], sorted(record('company.json')['stands'])
    copy = lambda w: os.path.join(OUT, f'sitting-{w}.webp')
    if '--check' in args:
        bad = [w for w in who if not os.path.exists(copy(w)) or Image.open(copy(w)).size != (WIDE, TALL)]
        for w in who:
            if w in bad: continue
            alpha = np.array(Image.open(copy(w)))[..., 3]
            if alpha[FACE - 12:FACE + 12, WIDE // 2 - 12:WIDE // 2 + 12].min() < 200 or alpha[-1].max() < 200: bad.append(w)
        print(f'Not as the page looks for them: {", ".join(bad)}' if bad else 'Every figure made')
        return 1 if bad else 0
    os.makedirs(OUT, exist_ok=True); asked = [a for a in args if not a.startswith('--')]
    for w in asked or who:
        if os.path.exists(copy(w)) and '--all' not in args and w not in asked: continue
        figure(w, seen).save(copy(w), 'WEBP', quality=84, alpha_quality=95, method=6)
        print(f'{w}: {os.path.getsize(copy(w)) // 1024} KB')
    return 0

if __name__ == '__main__': sys.exit(main(sys.argv[1:]))

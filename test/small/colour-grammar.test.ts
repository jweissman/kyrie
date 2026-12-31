import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ColourCensus } from '../support/colour-census';
import { Oklab } from '../support/oklab';

// Colour belongs to the atlas's indicators; words are neutral; gold is seen only in an indicator; nothing flashes a
// colour (the owner, 24 November, OR-187). The page's style sheets read for words set in gold, grounds filled with
// gold and animations of a hued colour: none (OR-189 burnt the census's thirteen down; it holds them at zero). And the
// two the owner found: a row lit, pressed or taken tints its ground in neutral ink whatever its tone (a gold row had
// flashed gold), and a reply the atlas marks shows its indicator, its words the ink of every reply (the aim's gold had
// been the words' colour).
const css = (f: string) => ColourCensus.strip(readFileSync(join(ColourCensus.dir, f), 'utf8'));

describe('the colour grammar', () => {
  it('sets no words in gold', () => { expect(ColourCensus.goldWords()).toEqual([]); });
  // Nor in any other hue (OR-291): a tag, a kicker, a hurt are words; their colour, where they have one, is the row's
  // indicator's.
  it('sets no words in any hue', () => { expect(ColourCensus.huedWords()).toEqual([]); });
  it('fills no ground with gold', () => { expect(ColourCensus.goldGrounds()).toEqual([]); });
  // The Atlas's indicators and colours on the menu's action rows alone (the owner, 25 November, OR-513: "text should
  // just be text"): no hued colour nor bar at the left of words in narration, feedback, the notes, the glance's told
  // lines, a conversation's words or the Book. Its twenty-one found burnt down to none, held there.
  it('draws no indicator nor Atlas colour off the action rows', () => { expect(ColourCensus.offRow()).toEqual([]); });
  // A colour set at run time through a custom property inline in a component counts as a colour (the place's mark's
  // dash had taken the place's tone through '--pm'): the reader finds the ones set, a row's and a pip's among them.
  it('reads the colours components set inline', () => {
    expect([...ColourCensus.inline()]).toEqual(expect.arrayContaining(['prism', 'pip', 'wf-tone']));
  });
  // The Atlas's colour only in its marks (the owner, 26 November): place-marks (horizontal), action-marks (vertical)
  // and lens-marks with the painted page's diamond; and, since 1 December, a fourth, the sure mark below; nothing
  // else, held at none.
  it('draws the Atlas\'s colour only in its four marks', () => { expect(ColourCensus.atlasOff()).toEqual([]); });
  // The fourth mark, and exactly it (the owner, 1 December: "some things will be 'deep' blue — a sure thing … we
  // should consider getting specific about color shades as well as hues"; OR-4916). It is the one Atlas colour let
  // beside narration, against the rule above that text is just text (OR-513), because it says something of the line
  // and nothing of an opportunity: the company knows it for sure (Leaf.sure). So it is held narrowly: a shade
  // (knowledge's blue, deep: the Atlas's Shade, not a sixth tone) is drawn by the sure mark and by no other rule, on
  // the page and in the Spectrum; and the mark is an indicator, a box with a ground beside the line, never a colour
  // of its words nor words of its own.
  it('draws a shade only as the sure mark, beside the line and never on its words', () => {
    expect(ColourCensus.shaded()).toEqual(['spectrum.css: .sure-mark.zx-sure', 'stage.css: .sure-mark']);
    expect(ColourCensus.sureDrawn()).toEqual(['background', 'border-radius', 'display', 'height', 'margin',
      'vertical-align', 'width']);
  });
  // The attributes' six lights (the owner, 28 December, DR-377: "the prismatic histogram for attributes") are a palette
  // of the hero page's own beside the Atlas's: cast through its bars, never on a word, a ground or a row.
  it('casts the attributes\' six lights through the histogram\'s bars alone', () => {
    const lit = ColourCensus.files().flatMap(f => [...ColourCensus.rules(css(f))]
      .filter(r => /(?:^|;)\s*(?!--)[\w-]+\s*:[^;]*var\(--light\b/.test(r.body)).map(r => `${f}: ${r.selector}`));
    expect(lit).toEqual(['hero.css: .hero-bar i']);
  });
  // One colour of a hurt (the owner, 25 December, DR-422: "it's red (because they're hurt) but oxblood and not
  // confusable with the red atlas indicator"; and 28 December, DR-389: "XP could 'always' be white"): drawn by the
  // measures of hit points and by nothing else, seen on the dark glass, and as far from each of the Atlas's colours as
  // two of those are from each other; from danger's ember, twice as far. A fight's cards draw it on either side
  // (OR-11072). And no brighter than the page it stands on (the owner, 25 December, OR-11313).
  it('draws hit points in an oxblood, never danger\'s ember nor a glaring one, and experience in white', () => {
    const drawn = ColourCensus.files().flatMap(f => [...ColourCensus.rules(css(f))]
      .filter(r => /var\(--hp\)/.test(r.body)).map(r => `${f}: ${r.selector}`));
    expect(drawn).toEqual(['aside.css: .aside-ring .left', 'foundations.css: .hp > i']);
    expect(css('reader.css')).toMatch(/\.bar i\.experience \{ background: var\(--ink\); \}/);
    const hp = Oklab.token('hp'), of = (token: string) => Oklab.apart(hp, Oklab.token(token));
    const tones = ['gold', 'ember', 'verdigris', 'azure', 'violet'];
    const least = Math.min(...tones.flatMap((a, i) => tones.slice(i + 1)
      .map(b => Oklab.apart(Oklab.token(a), Oklab.token(b)))));
    expect(tones.filter(t => of(t) < Math.max(least, 0.12))).toEqual([]);
    // Danger's ember above all, the other red of the page: darker than it, and twice as far as the nearest two.
    expect(of('ember')).toBeGreaterThan(2 * least);
    expect(Oklab.contrast(hp, '#000000')).toBeLessThan(Oklab.contrast(Oklab.token('ember'), '#000000') / 2);
    // Seen on the glass, as a mark that is no word has to be (WCAG 1.4.11).
    for (const ground of ['#101116', '#0B0C10', '#0D1014']) { expect(Oklab.contrast(hp, ground)).toBeGreaterThanOrEqual(3); }
    // The colour in it, against the ember's own and the gold's: the lime's had been half as much again.
    expect(Oklab.chroma(hp)).toBeLessThan(Oklab.chroma(Oklab.token('gold')));
  });
  it('flashes no colour', () => { expect(ColourCensus.flashes()).toEqual([]); });
  it('lights a row in neutral ink, never its tone', () => {
    expect(css('menu.css')).not.toMatch(/choice-row[^{]*\{\s*--row-tone:\s*var\(--tone-/);
  });
  it('marks a reply by its indicator, not by the colour of its words', () => {
    const talk = css('talk.css');
    // Its mark is on its edge, as a place's row has it (OR-13765), and nothing of a talk's puts it away.
    expect(css('place.css')).toMatch(/\.talk \.answer\)\s*\.choice-row\.choice-row > \.row-mark \{ left: 0/);
    expect(talk).not.toMatch(/\.row-mark[^{}]*\{[^}]*display: none/);
    const gilt = [...ColourCensus.rules(talk)].filter(r => /replies/.test(r.selector)
      && /color:\s*var\(--(tone-|gold)/.test(r.body));
    expect(gilt).toEqual([]);
  });
});

import { describe, expect, it } from 'bun:test';
import { RailMarks, type Framed } from '../../src/frame/rail-marks';
import type { Rail } from '../../src/presentation/glance-types';

// The rail as one list (OR-8296; the owner, 12 December: "the Rail is a _mess_ now … The 'inner sense' yin yang lens
// isn't treated like a lens. We seem to have lost the diamond"): every client draws the engine's one list, the lenses,
// then the tools; two lenses or more gathered behind the diamond. Yourself and the book are the party's aside's
// (RailMarks.asided; DR-382, OR-9217: "leaves only diamond for lenses and nav utils"), re-pinned on 28 December. No way
// back (OR-8724; the owner, 18 December: "There should be no 'back' icon in the rail"): the question's way back is its
// last row; and the person lens by its own glyph, whatever the place's question names (never the calling's emblem).
describe('the rail as one list', () => {
  const rail = (lenses: Rail['lenses']): Rail => ({ fold: 'folded', lenses, tools: ['compass', 'book'], diamond: [],
    unfolded: false, drawn: false });
  const self = { id: 'place:self', label: 'Yourself', tone: 'company', command: 'focus:page:2' };
  const back = { id: 'place:back', label: 'The way back', tone: 'way', command: 'go(x)', note: 'to the green' };
  const framed = (lenses: Rail['lenses'], place?: object): Framed => ({
    screen: { surfaces: ['lens_look', 'lens_wait'] } as unknown as Framed['screen'],
    leaf: { glance: { rail: rail(lenses) } as unknown as NonNullable<Framed['leaf']['glance']> },
    ...place ? { question: { focus: { kind: 'place' }, place: { marks: {}, ...place } } as unknown as Framed['question'] } : {} });
  it('lists the lenses, then the tools, and gathers them; the book and Yourself the aside\'s; never the way back', () => {
    const f = framed(['look', 'wait'], { back, self: { ...self, on: false } }), list = RailMarks.of(f);
    expect(list.marks.map(m => `${m.kind} ${m.part}`)).toEqual(['lens look', 'lens wait', 'tool compass']);
    expect(list.gathered).toBe(true);
    expect(RailMarks.asided(f).map(m => [m.part, m.label, m.glyph])).toEqual([['keep', 'Your character', 'the_book'],
      ['person', 'Yourself', 'yourself']]);
  });
  it('has no diamond for no lens; Yourself is on while its page is shown, and not under a lens open over it', () => {
    const f = framed([], { self: { ...self, on: true } }), list = RailMarks.of(f);
    expect([RailMarks.folded(list), list.gathered]).toEqual([[], false]);
    const on = (open?: 'look') => RailMarks.asided(f, open).filter(m => m.on).map(m => m.part);
    expect([on(), on('look')]).toEqual([['person'], []]);
  });
  it('lists the same for the runner, by part, kind and command', () => {
    const { rail: listed, aside } = RailMarks.listed(framed(['look'], { back, self }));
    const told = (marks: typeof listed) => marks?.map(m => [m.part, m.kind, m.command ?? '']);
    expect(told(listed)).toEqual([['look', 'lens', ''], ['compass', 'tool', '']]);
    expect(told(aside)).toEqual([['keep', 'tool', ''], ['person', 'lens', 'focus:page:2']]);
  });
});

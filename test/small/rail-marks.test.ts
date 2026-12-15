import { describe, expect, it } from 'bun:test';
import { RailMarks, type Framed } from '../../src/frame/rail-marks';
import type { Rail } from '../../src/presentation/glance-types';

// The rail as one list (OR-8296; the owner, 12 December: "the Rail is a _mess_ now … The 'inner sense' yin yang lens
// isn't treated like a lens. We seem to have lost the diamond"): every client draws the engine's one list, the lenses,
// the person lens among them, then the tools; two lenses or more gathered behind the diamond. No way back (OR-8724; the
// owner, 18 December: "There should be no 'back' icon in the rail"): the question's way back is its last row; and the
// person lens by its own glyph, whatever the place's question names (never the calling's emblem).
describe('the rail as one list', () => {
  const rail = (lenses: Rail['lenses']): Rail => ({ fold: 'folded', lenses, tools: ['compass', 'book'], diamond: [],
    unfolded: false, drawn: false });
  const self = { id: 'place:self', label: 'Yourself', tone: 'company', command: 'focus:page:2' };
  const back = { id: 'place:back', label: 'The way back', tone: 'way', command: 'go(x)', note: 'to the green' };
  const framed = (lenses: Rail['lenses'], place?: object): Framed => ({
    screen: { surfaces: ['lens_look', 'lens_wait'] } as unknown as Framed['screen'],
    leaf: { glance: { rail: rail(lenses) } as unknown as NonNullable<Framed['leaf']['glance']> },
    ...place ? { question: { focus: { kind: 'place' }, place: { marks: {}, ...place } } as unknown as Framed['question'] } : {} });
  it('lists the lenses with the person lens among them, then the tools, and gathers them; never the way back', () => {
    const list = RailMarks.of(framed(['look', 'wait'], { back, self: { ...self, on: false } }));
    expect(list.marks.map(m => `${m.kind} ${m.part}`)).toEqual(['lens look', 'lens wait', 'lens person',
      'tool compass', 'tool keep']);
    expect(list.gathered).toBe(true);
    expect(list.marks.find(m => m.part === 'person')?.glyph).toBe('yourself');
  });
  it('draws the person lens alone, ungathered, where it is the only lens, and on while its page is shown', () => {
    const list = RailMarks.of(framed([], { self: { ...self, on: true } }));
    expect(RailMarks.folded(list).map(m => [m.part, m.on])).toEqual([['person', true]]);
    expect(list.gathered).toBe(false);
  });
  it('lists the same for the runner, by part, kind and command', () => {
    expect(RailMarks.listed(framed(['look'], { back })).rail?.map(m => [m.part, m.kind, m.command ?? '']))
      .toEqual([['look', 'lens', ''], ['compass', 'tool', ''], ['keep', 'tool', '']]);
  });
});

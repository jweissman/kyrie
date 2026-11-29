import { describe, expect, it } from 'bun:test';
import { Creation } from '../../web/engine/creation';
import { EngineCreation } from '../../web/engine/engine-creation';
import { CreationPages } from '../../src/creation/creation-pages';
import type { Setting } from '../../src/creation/protocol';

// A step of making a life is asked by the engine with its pages and its ways out (OR-2411), as the place's question
// is: its cards three and More… a page where there are more than four, the page that holds the card chosen first, the
// page turned the engine's (a creation choice of its own), let go when the step changes; and Back, or Another country
// at the first step, and Set out now on a step, each a way out with its act. No client pages a step or makes its ways
// out (test/small/client-decisions, kind creation). Setting-independent: cards of its own, and a country of one origin.
const cards = (n: number) => [...Array(n).keys()].map(i => ({ id: `c${i}` }));
const names = { human: { she: ['Wenna'], he: ['Odo'], they: ['Wren'] } };
const setting: Setting = { title: 'Marshfen', generated: true, pitch: { heading: '', text: '' },
  origins: [{ id: 'debt', title: 'A debt', choice: 'You owe money' }], names,
  party: [Creation.protagonist('human', 'pages', names)] };
describe('a step of making a life', () => {
  it('is paged by the engine: four or fewer at once, else three and More…, the chosen card\'s page first', () => {
    expect(CreationPages.of({ cards: cards(4) })).toEqual({ shown: ['c0', 'c1', 'c2', 'c3'], at: 0, of: 1 });
    expect(CreationPages.of({ cards: cards(7) })).toEqual({ shown: ['c0', 'c1', 'c2'], at: 0, of: 3,
      more: { label: 'More…', aside: '1 of 3' } });
    expect(CreationPages.of({ cards: cards(7), chosen: 'c4' }).shown).toEqual(['c3', 'c4', 'c5']);
    expect(CreationPages.of({ cards: cards(7), chosen: 'c4' }, 2)).toMatchObject({ shown: ['c0', 'c1', 'c2'], at: 0 });
  });
  it('turns its page as the engine holds it, and lets it go when the step changes', () => {
    const made = new EngineCreation();
    made.begun(setting, { campaign: 'world', seed: 'pages' });
    const state = made.state(), at = state.at, step = () => made.state().steps.find(s => s.id === at)!;
    expect(state.steps.every(s => !!s.page)).toBe(true);
    const first = step().page!;
    made.choose('page', '');
    expect(step().page!.at).toBe(first.more ? (first.at + 1) % first.of : 0);
    const card = step().cards.find(c => !c.shut)!.id;
    made.choose(at as never, card);
    if (made.state().at !== at) { expect(step().page).toEqual(CreationPages.of(step())); }
  });
  it('says its ways out, each with its act', () => {
    expect(CreationPages.edges(false, true).map(e => [e.label, e.act])).toEqual([['Another country', 'another'],
      ['Set out now', 'set-out']]);
    expect(CreationPages.edges(true, false).map(e => [e.label, e.act])).toEqual([['Back', 'back']]);
    const made = new EngineCreation();
    made.begun(setting, { campaign: 'world', seed: 'pages' });
    const state = made.state();
    expect(state.steps[0]!.edges!.map(e => e.act)).toEqual(['another', 'set-out']);
    expect(state.steps[1]!.edges!.map(e => e.act)).toEqual(['back', 'set-out']);
    // Setting out's own page, the review: back to the last step, and no setting out at once beside its own row.
    expect(state.edges.map(e => e.act)).toEqual(['back']);
  });
});

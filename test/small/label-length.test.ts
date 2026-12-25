import { describe, expect, it } from 'bun:test';
import { FirstChoice } from '../../src/creation/first-choice';
import { OpeningPages } from '../../src/creation/opening-pages';

// Action labels concise and literal (OR-301, the owner's cold play of 24 November: "We come into the world as we are"
// far too long; literary language belongs to the presentation around a row, never its label). Every label the engine
// offers on the warrior's walk (the four, the rest, every lens and what each row opens), and the ways in: those over
// forty characters, counted by their distinct words (the chances said beside them apart), held at their honest
// baseline (24 November) and lowered as they are mended, never met by cutting words a row needs. 77 when first
// counted; 57 once a haggle was "Haggle with Mabel for a lantern" (data/rules/services.kyr). The rest, by family (a
// question about an aim, a way named twice, a talk and its question), is OR-293. The warrior's walk's labels are
// test/label-length-walk (CI's suite: the golden walk whole, about 20 s, past the push lane's ten).
describe('an action label', () => {
  it('is short on the way in: every row of the title, of a paused game and of how a life begins', () => {
    const cards = [...FirstChoice.title({ seed: 'bakelo', where: 'The lane' }).cards, ...FirstChoice.step().cards,
      ...([undefined, 'settings'] as const).flatMap(at => OpeningPages.options({ size: 'usual', rolls: 'shown' },
        { paused: true, ...at ? { at } : {} }).rows.map(r => ({ name: r.label })))];
    expect(cards.filter(c => c.name.length > 24).map(c => c.name)).toEqual([]);
    expect(FirstChoice.step().cards.find(c => c.id === 'set-out-now')?.name).toBe('A new life, at once');
  });
});

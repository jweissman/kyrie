import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { RunnerOffer } from '../../src/cli/runner-offer';

// What leaves comes last (Leaving), and still the runner's first rows are never none where the page has one: in
// Ironkeep's gate-passage, the portcullis too heavy for them, the page drew the way out alone, and the runner's turn
// led with nothing and held it last of seventeen (a1's ranger, press 70, 27 December; OR-12567).
const passage = (more = '') => `
  Place keep "the keep" is site.
  Place gate "the gate-passage" is room within keep.
  Place road "the road" is room outdoors.
  Passage out "the way out" is path between gate and road.
  ${more}
  Company party "You" of 1 at gate.`;
const offered = async (more?: string) => {
  const t = await Tiny.start(passage(more), { horizon: ['probing'] });
  const { offer } = RunnerOffer.of(t.screen, t.glance, new Map());
  return { first: offer.primary.map(o => o.label), rest: offer.rest.map(o => o.label) };
};
describe('a way out, among the runner\'s rows', () => {
  it('is the first where it is all the page leads with, and held once', async () => {
    const { first, rest } = await offered();
    expect(first).toEqual(['Out to the road']);
    expect(rest).not.toContain('Out to the road');
  });
  it('is the last of the rest where there is anything else to lead with', async () => {
    const { first, rest } = await offered('Thing bell "the bell" at gate { State still "The bell hangs still.".'
      + ' Change ring "Ring the bell" from still to still. }');
    expect(first.length).toBeGreaterThan(0);
    expect(first).not.toContain('Out to the road');
    expect(rest.at(-1)).toBe('Out to the road');
  });
});

import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Played } from '../support/played';

// A way by water is told in water's words (OR-7225): crossing Ostrel Mere by its ferry (A Face for the Whale), the
// company had "set out from the still water off the quay in the full of the afternoon, the road pale with dust", the
// travel voice's setting out read for a road whatever the passage. A ferry puts out; a road is walked.
const mere = (kind: string) => `
  Place quay "the quay" is room at 0, 0 outdoors.
  Place far "the far shore" is room at 3, 0 outdoors.
  Passage crossing "the water to the far shore" is ${kind} between quay and far taking 1 hour.
  Company party "You" of 1 at quay.
  Goal false.`;
// Set out at eight, at one or at six: the hours waited first.
const hours: Record<string, number> = { morning: 0, afternoon: 5, evening: 10 };
const told = async (kind: string, at: string) => {
  const t = await Tiny.start(mere(kind), { horizon: [] });
  for (let i = 0; i < hours[at]!; i++) { await Played.leg(t.session, 'wait_hour'); }
  const event = await Played.leg(t.session, 'go(t__crossing,t__far)');
  return (event.voiced ?? []).filter(v => v.kind === 'journey-depart').map(v => v.text).join(' ');
};
describe('a way by water', () => {
  it('puts out from where it begins, never on a road or in its dust', async () => {
    for (const at of ['morning', 'afternoon', 'evening']) {
      const said = await told('ferry', at);
      expect([at, said]).toEqual([at, expect.stringMatching(/put out|push off|the boat/)]);
      expect(said).not.toMatch(/dust|underfoot|ruts|hedges|road|path/);
    }
  });
  it('by a road is walked, as before', async () => {
    expect(await told('path', 'morning')).toMatch(/You (leave|set out from) the quay/);
    expect(await told('path', 'afternoon')).not.toMatch(/put out|push off/);
  });
});

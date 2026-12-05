import { describe, expect, it } from 'bun:test';
import { PlayTool } from '../../../src/cli/play-tool';
import { StockOpenings } from '../../../src/world/stock-openings';
import type { Journey } from '../../../src/session/journey';

// The contested opening (the owner, 6 December: doc/design/direction-2026-12-06-contested.md; its teleplay,
// doc/design/teleplays/oubliette.md): the oubliette under the mill at the ford, begun on two reference seeds. Its
// properties, never a transcript: the life begins in the pitch dark and the first act offered makes a light; the
// inciting event (the captain's threat through the grate) is known within five acts; Wenna is won against her will
// and joins in the same act; and an untied knot (the alarm-bell rope) puts a rider in the yard beside the captain,
// where a cut one leaves him alone. Whole drawn lives, about thirty seconds: CI's suite and the night's
// (test/lanes.json).
const begin = async (world: string): Promise<Journey> =>
  (await PlayTool.start(PlayTool.parse(['--world', world, '--as', 'human/warrior/Aud', '--opening', 'oubliette']))).journey;
const pit = (j: Journey) => j.holds('at', 'party', 'region__s1_oubliette_pit');
const into = ['Strike your flint over the dry straw', 'Feel through the straw', "Throw the straw rope at Wenna's feet",
  'To the wheel-race cellar', 'Attack'];

const opened = async (world: string): Promise<void> => {
  const j = await begin(world);
  expect(pit(j)).toBe(true);
  expect(j.holds('benighted', 'party')).toBe(true);
  expect(j.takes('wheel-race')).toBe(false);
  // A prisoner holds nothing: no torch or candle beside the authored flint, and the origin's errand neither offered
  // nor headed until the opening is left for the town.
  expect(j.choices().some(c => /^light_\w*\(|^use_item\(/.test(c.command))).toBe(false);
  expect(j.choices().some(c => c.command?.startsWith('follow:'))).toBe(false);
  let acts = 0;
  for (const step of into.slice(0, 3)) {
    await j.play(step); acts++;
    if (acts === 1) { expect(j.holds('benighted', 'party')).toBe(false); }
    if (j.holds('knows', 'party', 'oubliette__threat')) { break; }
  }
  expect(acts).toBeLessThanOrEqual(5);
  expect(j.holds('knows', 'party', 'oubliette__threat')).toBe(true);
  await j.play(...into.slice(1, 3));
  // Won, she joins in the same act: no second "Ask to join".
  expect(j.holds('travelsWith', 'oubliette__wenna', 'party')).toBe(true);
  expect(j.offers('Ask Wenna Hale to join the company')).toBe(false);
  expect(j.choices().some(c => c.command?.startsWith('follow:'))).toBe(false);
  expect(j.screen().aims ?? []).toEqual([]);
};

describe('the contested opening, the oubliette under the mill', () => {
  it('on s0: light first, the threat within five acts, and Wenna won', () => opened('s0'), 60000);
  it('on fresh1: light first, the threat within five acts, and Wenna won', () => opened('fresh1'), 60000);
  it('changes the yard by the bell-rope: cut, the captain stands alone', async () => {
    const rider = async (cut: boolean) => {
      const j = await begin('s0');
      await j.play(...into, ...cut ? ['Cut the bell-rope'] : [], 'Up to the mill yard');
      return j.holds('at', 'oubliette__riders', 'region__s1_oubliette_yard');
    };
    expect(await rider(false)).toBe(true);
    expect(await rider(true)).toBe(false);
  }, 60000);
  it("takes the company's gear into Morrow's strongbox in the granary, to be taken back there", async () => {
    const j = await begin('s0');
    expect(j.holds('inside', 'oubliette__held_1', 'oubliette__strongbox')).toBe(true);
    await j.play(...into, 'Up to the mill granary');
    expect(j.offers('from Captain Morrow')).toBe(true);
  }, 60000);
  it('is drawn among the openings for a new life in the reference game, never for a kept or named world', () => {
    expect(StockOpenings.drawable).toContain('oubliette');
    expect(StockOpenings.drawable).toContain(undefined);
    expect(StockOpenings.chosen('iscoed')).toBe('adit');
    expect(StockOpenings.chosen('a1')).toBeUndefined();
    const fresh = Array.from({ length: 40 }, (_, i) => `fresh${i}`).map(s => StockOpenings.chosen(s));
    expect(fresh).toContain('oubliette');
  });
});

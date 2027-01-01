import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { WaysShown } from '../support/ways-shown';

// One of a page's own rows leaves the place (OR-11698): a place of streets, come to by any of them, has no way back on
// its page, and where the page leads with things to do every way out had been the ways lens's alone.
describe('a place of streets', () => {
  const streets = ['Wain Row', 'the Shambles', 'the Mercer Steps', 'the Wharf', 'Northgate'];
  const things = ['pump', 'trough', 'bell', 'gate'];
  const square = (n: number) => `
    Place town "Hob's Cross" is settlement.
    Place cross "the cross" is room within town outdoors.
    Place lane "Tanner's Lane" is room within town outdoors.
    Passage up "the lane" is path between cross and lane.
    ${streets.map((x, i) => `Place street${i} "${x}" is room within town outdoors.
      Passage to${i} "the way" is path between cross and street${i}.`).join('\n')}
    ${things.slice(0, n).map(x => `Thing ${x} "the ${x}" at cross { State still "The ${x} is still.". State moved "The ${x} has been moved.".
      Change move_${x} "Move the ${x}" from still to moved. }`).join('\n')}
    Company party "You" of 1 at lane.
    Goal false.`;
  // As the offer is where the place is led with things to do and no way has a reason of its own (Offers.scene): so many
  // things among the four, and every way in the rest.
  const page = async (n: number) => {
    const t = await Tiny.start(square(n), { pages: true, horizon: ['probing'], unread: true });
    await t.perform('go(t__up,t__cross)');
    const { primary, rest } = t.glance.offer!, all = [...primary, ...rest];
    const acts = all.filter(o => o.does === 'change_thing'), empty = { promoted: [], rest: [] };
    const glance = { ...t.glance, lenses: { place: empty, things: empty },
      offer: { primary: acts, rest: all.filter(o => !acts.includes(o)) } };
    const leaf = { ...t.leaf, glance } as unknown as typeof t.leaf;
    const { rows, back } = WaysShown.page({ screen: t.screen, leaf })!;
    expect(back).toBeUndefined();
    return rows.map(r => r.label);
  };
  // Where the ways are more than two pages hold, that row asks for one of them (WaysRow, OR-13284); and with every way
  // behind it, the one row left is no page of its own (OR-13415). Where they are fewer, the turn to them is the fourth
  // of the page, and no fifth row (OR-13760).
  it('has a way out among its rows, where none of what it leads with goes anywhere', async () => {
    expect(await page(1)).toEqual(['Move the pump', 'To Northgate', 'To the Mercer Steps']);
    expect(await page(3)).toEqual(['Move the pump', 'Move the trough', 'Move the bell', 'More ways…']);
  }, 20000);
  // Four things to do, and the last of them gives its place, still a lens away.
  it('is never more than four rows for it', async () => {
    expect(await page(4)).toEqual(['Move the pump', 'Move the trough', 'Move the bell', 'More ways…']);
  }, 20000);
});

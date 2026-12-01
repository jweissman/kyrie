import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { Tiny } from '../support/tiny';

// Below is hungry work (OR-5442; doc/design/economy-1201.md: in five expeditions to the first dungeon not one ration
// had been eaten, every meal the inn's supper). Gone down into an unlit place, the company eats within the hour, and
// every six hours while it stays below; come up, no meal comes sooner than one already due. A company gone down with
// nothing to eat goes hungry.
const yard = (rations: number) => `
  Place yard "the yard" is room at 0, 0 outdoors.
  Place hole "the hole" is room at 1, 0 indoors.
  Passage steps "the steps" is stair between yard and hole.
  Company party "You" of 1 at yard.
  Initially Assert unlit(hole).
  Initially Set quantity(party, rations) to ${rations}.`;
const n = (t: Tiny, name: string, ...args: string[]) => t.world.number(ModuleWriter.call(name, ...args));

describe('below, out of the day', () => {
  it('eats a ration within the hour of going down, and every six hours there', async () => {
    const t = await Tiny.start(yard(3), { horizon: ['needs'] });
    await t.perform('go(t__steps,t__hole)');
    expect(n(t, 'nextMeal', 'party') - n(t, 'watch', 'clock')).toBe(6);
    await t.perform('wait_hour(party)');
    expect(n(t, 'quantity', 'party', 'rations')).toBe(2);
    for (let i = 0; i < 6; i++) { await t.perform('wait_hour(party)'); }
    expect(n(t, 'quantity', 'party', 'rations')).toBe(1);
    await t.perform('go(t__steps,t__yard)');
    expect(t.world.test(ModuleWriter.call('downBelow', 'party'))).toBe(false);
    for (let i = 0; i < 4; i++) { await t.perform('wait_hour(party)'); }
    expect(n(t, 'quantity', 'party', 'rations')).toBe(1);
  });
  it('goes hungry down there with nothing to eat', async () => {
    const t = await Tiny.start(yard(0), { horizon: ['needs'] });
    await t.perform('go(t__steps,t__hole)');
    await t.perform('wait_hour(party)');
    expect(t.world.test(ModuleWriter.call('hungry', 'party'))).toBe(true);
  });
});

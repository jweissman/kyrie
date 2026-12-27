import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// Each probe on the kernel and the packages it reads (OR-407).
const start: typeof Tiny.start = (kyr, options = {}) => Tiny.start(kyr, { horizon: ['conflict'], ...options });

// At the place an aim is about, a door off it is not the aim's for being a door not yet gone through (M21's
// playability list, PL-12): at Highburgh's bailey, where the fevered child is, the gold had gone through every door on
// the green in turn, the general store, the chandlery and back, and none had herbs. An aim gone to by a place on the
// way to what it is about is another matter: the stair down from the churchyard to the crypt the dead are in is its
// way on (`toward … by …`, AimRoute.onward).
const green = `
  Place hythe "Hythe" is settlement.
  Place green "the green at Hythe" is room within hythe outdoors.
  Place store "the general store" is room within hythe indoors.
  Place forge "the forge" is room within hythe indoors.
  Place yard "the churchyard" is room within hythe outdoors.
  Place crypt "the crypt" is room within hythe underground 1 down.
  Passage store_door "the store's door" is door between green and store.
  Passage forge_door "the forge door" is door between green and forge.
  Passage gate "the lych-gate" is gate between green and yard.
  Passage stair "the crypt stair" is stair between yard and crypt.
  Company party "You" of 1 at green.
  Person dead "the restless dead" at crypt { Role "the dead, up out of their graves". Species zombie. }
  Objective fever when true "A child on {green} has a fever, and needs herbs.".
  Objective crypt when true toward dead by yard "Lay the dead under {yard}.".
  Goal false.`;
const gold = (t: Tiny) => t.gold.map(a => a.label);

describe('gold at the place an aim is about', () => {
  it('is on no door off it for being a door not yet taken', async () => {
    const t = await start(green);
    t.follow('fever');
    expect(gold(t)).toEqual([]);
  });
  it('is on the way on from the place an aim is gone to by', async () => {
    const t = await start(green);
    await t.follow('crypt').play('To the churchyard');
    expect(t.where()).toBe('t__yard');
    expect(gold(t)).toEqual([expect.stringMatching(/crypt/)]);
  });
  // Meggy found in her kitchen, with nothing yet to be done there, a supper toward her "by the square" had led to the
  // square from every other door of the town, eight times in a morning (OR-12375, fowigono's warrior).
  it('is on that place no more once the company has been to what the aim is about', async () => {
    const t = await start(green.replace('Species zombie.', 'Species zombie. Peaceable.'));
    await t.follow('crypt').play('To the general store');
    expect(gold(t)).toEqual([expect.stringMatching(/churchyard/)]);
    for (const way of ['store_door,t__green', 'gate,t__yard', 'stair,t__crypt', 'stair,t__yard', 'gate,t__green', 'store_door,t__store']) {
      await t.perform(`go(t__${way})`);
    }
    expect([t.where(), gold(t)]).toEqual(['t__store', []]);
  });
  // Sent to the undercroft by the churchyard, a company in the crypt had been led up to it again, and down, the charnel
  // passage beyond the crypt never tried (OR-12374, kite's warrior).
  it('is never back on that place from under the ground gone into by it', async () => {
    const t = await start(green.replace(/toward dead by yard/, 'toward cellar by yard').replace('  Goal false.', `
      Place charnel "the charnel passage" is room within hythe underground. Place cellar "the undercroft" is room within hythe underground.
      Passage arch "a low arch" is passage between crypt and charnel. Passage steps "the steps" is steps between charnel and cellar.
      Goal false.`).replace('Species zombie.', 'Species zombie. Peaceable.'));
    await t.follow('crypt').play('To the churchyard', 'Down to the crypt');
    const row = (way: string) => t.glance.acts.find(a => a.label.includes(way));
    expect([!!row('churchyard')?.continues, !!row('charnel')]).toEqual([false, true]);
    await t.play('charnel');
    expect(t.glance.acts[0]!.label).toMatch(/undercroft/);
  });
});

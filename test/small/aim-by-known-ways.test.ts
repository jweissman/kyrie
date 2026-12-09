import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// The aim's way is worked out only through ways the company knows (OR-2326): the undercroft's way-out aim toward the
// shrine had named its step the way through the arch the company had not found, so no row was gold. Built as the
// undercroft is: an arch hidden in the far wall until a fact is known, and the long way round by a cellar and its
// trapdoor, walked once. Unfound, the arch is no way and the gold leads round by the cellar; found, it is the step.
const undercroft = (found: boolean) => `
  Place crypt "the undercroft" is room at 0, 0.
  Place shrine "the shrine" is room at 1, 0.
  Place cellar "the cellar" is room at 0, 1.
  Entity arch_found: fact "An arch is hidden in the far wall of the undercroft.".
  Passage arch "the arch in the far wall" is path between crypt and shrine hidden until arch_found.
  Passage door "the low door" is path between crypt and cellar.
  Passage hatch "the trapdoor" is path between cellar and shrine.
  Company party "You" of 1 at crypt.${found ? '\n  Initially Assert established(arch_found). Initially Assert knows(party, arch_found).' : ''}
  Objective out when not been(party, shrine) toward shrine "Go up to {shrine}.".
  Goal false.`;
const led = async (found: boolean) => {
  const t = (await Tiny.start(undercroft(found), { horizon: ['probing'] })).follow('out');
  await t.perform('go(t__door,t__cellar)');
  await t.perform('go(t__door,t__crypt)');
  return { aimed: t.glance.aimed, gold: t.gold.map(g => g.label) };
};
describe("the aim's way out of the undercroft", () => {
  it('goes round by the ways known while the arch is unfound', async () => {
    expect(await led(false)).toEqual({ aimed: ['exit:t__cellar'], gold: ['To the cellar'] });
  });
  it('goes by the arch once it is found', async () => {
    const found = await led(true);
    expect(found.aimed).toEqual(['exit:t__shrine']);
    expect(found.gold).toEqual([expect.stringMatching(/shrine/)]);
  });
});

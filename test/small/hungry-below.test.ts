import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { Tiny } from '../support/tiny';
import { KyrTemplates } from '../../src/world/kyr-template';
import { DeepSites } from '../../src/world/deep/deep-sites';

// Below is hungry work (OR-5442; doc/design/economy-1201.md (archived: docs-prune-2026-12-28): in five expeditions to
// the first dungeon not one ration
// had been eaten, every meal the inn's supper). Gone down into a deep site's levels, the company eats within the hour,
// whenever it last ate; come up and gone down again, it eats again; gone down with nothing to eat, it goes hungry.
// The deep's own lines (data/generation/deep/sites.kyrt: levels, hungry, levelof), on needs.
const deep = (n: number) => [`
  Place yard "the yard" is room at 0, 0 outdoors.
  Place level "the first level" is room at 2, 0 indoors.
  Place hole "the hole" is room at 1, 0 indoors.
  Passage steps "the steps" is stair between yard and hole.
  Company party "You" of 1 at yard.
  Initially Set quantity(party, rations) to ${n}.`,
...['levels', 'hungry', 'levelof'].flatMap(g => KyrTemplates.group(DeepSites.template, g,
  { site: 'deep', room: 'hole', level: 'level' }, 'hungry-below'))].join('\n');
const rations = (t: Tiny) => t.world.number(ModuleWriter.call('quantity', 'party', 'rations'));

describe('below, out of the day', () => {
  it('eats a ration within the hour of each descent', async () => {
    const t = await Tiny.start(deep(3), { horizon: ['needs'] });
    await t.perform('go(t__steps,t__hole)');
    expect(rations(t)).toBe(3);
    await t.perform('wait_hour(party)');
    expect(rations(t)).toBe(2);
    await t.perform('wait_hour(party)');
    expect(rations(t)).toBe(2);
    await t.perform('go(t__steps,t__yard)');
    await t.perform('go(t__steps,t__hole)');
    await t.perform('wait_hour(party)');
    expect(rations(t)).toBe(1);
  });
  it('goes hungry down there with nothing to eat', async () => {
    const t = await Tiny.start(deep(0), { horizon: ['needs'] });
    await t.perform('go(t__steps,t__hole)');
    await t.perform('wait_hour(party)');
    expect(t.world.test(ModuleWriter.call('hungry', 'party'))).toBe(true);
  });
});

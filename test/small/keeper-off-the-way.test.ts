import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { Tiny } from '../support/tiny';
import { HeldLead } from '../../src/presentation/held-lead';

// A keeper beyond the company, on the quickest way it knows and not on the one the gold goes by, which goes round a
// drop there is no coming back by (Guarded.way), holds no aim back (OR-12176): in pufopude the delver at the foot of
// the chalked stair was kept from the company by what stands in the gallery under a drop, and at home, in place of
// getting him up, the page offered an errand to another country.
const deep = (ways: string) => `
  Place green "the green" is room outdoors.
  Place deep "the old halls" is site.
  ${[['hall', 'the gate-hall'], ['pipes', 'the pipe gallery'], ['stair', 'the head of the stair'],
    ['foot', 'the foot of the stair']].map(([id, name]) => `Place ${id} "${name}" is room within deep.`).join('\n  ')}
  Place den "somewhere else" is room.
  Passage mouth "the way in" is path between green and hall taking 5 minutes.
  Passage arch "the arch" is path between pipes and foot taking 1 minute.
  ${ways}
  Company party "You" of 1 at hall.
  Person mud "the mud elementals" at den { Role "mud elementals". Species wolf. Level 3. Numbers 6. Pronouns they. }
  Person swein "Swein Pendle" at foot { Role "delver". Ancestry human. Peaceable. Pronouns he. }
  Relation up(entity).
  Objective lift when not up(swein) toward swein "Get Swein Pendle up, and bring him out.".
  Goal false.`;
// The aim offered on the green, the whole of it walked and the keeper come in behind the company.
const offered = async (ways: string, ...walk: string[]) => {
  const t = await Tiny.start(deep(ways), { horizon: ['inhabitants', 'conflict'], unread: true });
  await t.play(...walk.map(place => `>t__${place}`));
  t.campaign.commitWorld(t.world.apply([{ kind: 'retract', call: ModuleWriter.call('at', 't__mud', 't__den') },
    { kind: 'assert', call: ModuleWriter.call('at', 't__mud', 't__pipes') }]));
  return HeldLead.pull(t.campaign, t.look().screen)?.label;
};
describe('a keeper off the way the gold goes', () => {
  it('holds no aim back where that way goes round it', async () => {
    expect(await offered(`Passage drop "the drop" is shaft between hall and pipes one way taking 1 minute.
      Passage door "the door" is path between hall and stair taking 5 minutes.
      Passage steps "the steps" is steps between stair and foot taking 5 minutes.`,
    'pipes', 'foot', 'stair', 'hall', 'green')).toBe('Resolve to get Swein Pendle up');
  });
  it('holds it back where there is no other', async () => {
    expect(await offered('Passage drop "the crawl" is path between hall and pipes taking 1 minute.',
      'pipes', 'foot', 'pipes', 'hall', 'green')).toBeUndefined();
  });
});

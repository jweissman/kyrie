import { describe, expect, it } from 'bun:test';
import type { CreatureStore } from '../../src/creature-store';
import { Tiny } from '../support/tiny';

// One who left the company in the night is no longer told of as one of it: the carter gone home to bury his uncle had
// been told as mending beside the company he had left ("Hamo recovers 2 HP."), on the page that told his going.
const world = (stays: boolean) => `
  Place green "the green" is room outdoors.
  Person hob "Hob Ware" at green { Role "a drover". Ancestry human. Calling warrior. Level 1. Peaceable. Pronouns he. }
  Company party "You" of 1 at green. Initially Set quantity(party, rations) to 6.
  Initially Assert restful(green). Initially Assert weary(party).
  Action take(actor: group, who: group) "Take {who} on" { Requires able(actor) and at(who, green)
      and distinct(actor, who) and not travelsWith(who, actor). Time 1 minute.
    Resolve enlist(who, actor). On success { Assert travelsWith(who, actor). Retract at(who, green). } }
  ${stays ? '' : `Rule goes when travelsWith(hob, party) and watch(clock) >= 36 once says "{hob} goes home."
    { Retract travelsWith(hob, party). Assert at(hob, green). }`}
  Goal false.`;
const night = async (stays: boolean) => {
  const t = await Tiny.start(world(stays),
    { horizon: ['bonds', 'belongings', 'care', 'needs', 'services', 'inhabitants'] });
  await t.play('Take Hob Ware on');
  const { creatures } = t.campaign as unknown as { creatures: CreatureStore };
  const lease = creatures.acquire([...t.campaign.readout.partyIds]);
  try {
    for (const c of lease.creatures) { c.state.hp = 3; }
    lease.commit(lease.creatures);
  } finally { lease.release(); }
  t.campaign.refreshProjection();
  await t.perform(t.campaign.offered().find(o => /^rest\(/.test(o.id))!.id);
  return (t.leaf.exchange?.lines ?? []).map(l => l.text).join(' ');
};
describe('one who left the company as the night was slept', () => {
  it('is told as mending while he is of it, and not once he has gone', async () => {
    expect(await night(true)).toMatch(/You recover \d+ HP \(\d+ HP\)\. Hob Ware recovers \d+ HP \(\d+ HP\)\./);
    const gone = await night(false);
    expect(gone).toMatch(/Hob Ware goes home\. You recover \d+ HP/);
    expect(gone).not.toContain('Hob Ware recovers');
  }, 20_000);
});

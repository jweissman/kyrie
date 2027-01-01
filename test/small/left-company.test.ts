import { describe, expect, it } from 'bun:test';
import type { CreatureStore } from '../../src/creature-store';
import { Foundings } from '../../src/world/founding';
import { KyrTemplates } from '../../src/world/kyr-template';
import { RegionRecruits } from '../../src/world/region-recruits';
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
    { horizon: ['bonds', 'belongings', 'care', 'needs', 'services', 'inhabitants'], unread: true });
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

// The keeper of the inn, who had said that Giles was looking for work, said it again the evening he had left the
// company: "'Giles Marsh, at the well. That one is looking for work.'", and he stood at the wall he had gone back to
// (impatient-presser-v3-11, P147; OR-13344). The lines are the country's own (travellers.kyrt), of Hob Ware here.
const { hiring, parted } = RegionRecruits.table, words = { keeper: 'Aiden', house: '', traveller: '{hob}', who: '{hob}' };
const inn = KyrTemplates.group(RegionRecruits.template, 'hiring', { who: 'hob', where: 'inn',
  hiring: JSON.stringify(Foundings.fill(hiring, words)), parted: JSON.stringify(Foundings.fill(parted, words)) }, 'travellers');
describe('one who left the company for something of their own', () => {
  it('is told of as having been of it, where they are, and no more as looking for work', async () => {
    const t = await Tiny.start(`${inn.join('\n')}
  Entity hire: fact "Hob Ware is looking for work.".
  Place bones "the bone-house" is room indoors.
  Passage door "the door" is path between inn and bones taking 10 minutes.
  Person hob "Hob Ware" at inn { Role "a drover". Ancestry human. Peaceable. Pronouns he. }
  Company party "You" of 1 at inn.
  Action take(actor: group, who: group) "Take {who} on" { Requires able(actor) and at(who, inn)
      and distinct(actor, who) and not travelsWith(who, actor). Time 1 minute.
    Resolve enlist(who, actor). On success { Assert travelsWith(who, actor). Retract at(who, inn). } }
  Stage favour "a favour" of hares-in-the-wall at ?here when at(party, ?here) and at(party, bones)
    and travelsWith(?who, party) { asker bound to ?who. }
  Goal false.`, { horizon: ['bonds', 'conflict', 'inhabitants', 'belongings', 'care', 'probing'] });
    const told = () => t.leaf.situation.join(' ');
    expect(told()).toContain('That one is looking for work');
    await t.play('Take Hob Ware on', 'To the bone-house', 'To the inn', ...Array.from({ length: 7 }, () => 'Wait an hour'));
    expect(t.journey.at('hob')).toBe('t__bones');
    expect(told()).not.toContain('looking for work');
    expect(told()).toContain('‘I hear Hob Ware is at the bone-house,’ says Aiden. ‘I had thought you went together.’');
  });
});

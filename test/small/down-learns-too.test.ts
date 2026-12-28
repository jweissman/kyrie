import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// Whoever took part in a fight that is won learns from it, standing at its end or not (the SRD's; OR-13018). A warrior
// who had hit the walled-up cantor hardest and fallen to it learnt nothing, and nor did the mage whose fire finished
// it, while the two who stood behind them had 1,980 each: "the thing most likely to make me stop"
// (impatient-presser-v3-10, P99 and P163).
const kyr = `
  Place hall "the hall" is room.
  Place den "the den" is room.
  Passage arch "the arch" is doorway between hall and den taking 1 minute.
  Company party "You" of 2 at den.
  Person gang "the gang" at den { Role "three cutpurses". Ancestry human. Calling commoner. Level 2. Numbers 3.
    Temperament territorial. }
  Person others "the others" at den { Role "a cutpurse". Ancestry human. Calling commoner. Level 1. Numbers 1.
    Temperament wary. }`;
const start = (seed: string) => Tiny.start(kyr, { seed, horizon: ['inhabitants'], party: [
  { name: 'Aud', raceId: 'human', classId: 'warrior', level: 6 }, { name: 'Wyn', raceId: 'human', classId: 'mage', level: 1 }] });
const company = (t: Tiny) => t.session.campaign.readout.partyIds.map(id =>
  t.session.campaign.readout.creatures.find(c => c.id === id)!);
// The first fight won in which the second of them is down at its end and lives.
const fallen = async () => {
  for (let n = 0; n < 40; n++) {
    const t = await start(`d${n}`), had = company(t).map(c => c.state.experience);
    await t.perform('attack(t__gang)');
    const [aud, wyn] = company(t);
    if (aud!.state.hp > 0 && wyn!.state.hp <= 0 && !wyn!.state.conditions.some(c => c.id === 'dead' || c.id === 'slain')) {
      return { t, gained: company(t).map((c, i) => c.state.experience - had[i]!) };
    }
  }
  throw new Error('nobody was down at the end of any');
};
describe('whoever is down as a fight is won', () => {
  it('learns from it as those who stand do', async () => {
    const { gained } = await fallen();
    expect(gained[0]).toBeGreaterThan(0);
    expect(gained[1]).toBe(gained[0]!);
  }, 60000);
  it('learns nothing of the next, begun while they are still down', async () => {
    const { t } = await fallen(), had = company(t).map(c => c.state.experience);
    await t.perform('attack(t__others)');
    const now = company(t).map(c => c.state.experience);
    expect([now[0]! > had[0]!, now[1]]).toEqual([true, had[1]!]);
  }, 60000);
});

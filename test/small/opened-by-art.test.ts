import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import type { CreatureStore } from '../../src/creature-store';

// Knock a verb on a door (OR-1103; the owner, 26 November: "this door opens" is a verb): `Try opening on it.`, cast at
// what a lock holds, from the thing itself (data/rules/elements.kyr's loose_at), tries the kernel's verb `opening` on
// it, and the kernel's opening rule (data/rules/probing.kyr) answers the try with the lockwork change already
// written of it, as if its lock were picked. No author's edit: the chest knows only that its lock wants lockwork.
// To a company nobody of which could pick it, the page says it once, as the lock's own act with the cast beside it
// (OR-11101, test/small/spell-asked-for); the spell at the thing itself stands for one who could pick it by hand.
const strongroom = `
  Place keep "the keep" is settlement.
  Place cell "the strongroom" is room within keep.
  Company party "You" of 1 at cell.
  Thing chest "an iron-bound chest" at cell {
    State locked closed "An iron-bound chest, its hasp locked.".
    State open "The chest stands open, its hasp hanging.".
    Change pick "Pick the chest's lock" from locked to open needing lockwork.
  }
  Goal false.`;
const learned = (t: Tiny) => {
  const lease = (t.campaign as unknown as { creatures: CreatureStore }).creatures.acquire(['t__party_1']);
  try {
    lease.creatures[0]!.state.learnedAbilities.push('knock');
    lease.commit(lease.creatures);
  } finally { lease.release(); }
};
const knock = (t: Tiny) => t.journey.choices().map(c => c.command).filter(c => /^loose_at\(.*knock/.test(c));
describe('a lock opened by art', () => {
  it('opens to Knock cast at it, by the change its lock is written with', async () => {
    const t = await Tiny.start(strongroom, { rules: ['world', 'elements'],
      party: [{ name: 'Aud', raceId: 'human', classId: 'mage', level: 3 }] as never });
    // A mage of the third level who has learned Knock.
    learned(t);
    // A while waited: the world's rules have read the chest (its lock suits the try) and the company what it can cast.
    await t.perform('wait');
    expect(knock(t)).toEqual([]);
    const cast = t.campaign.offered().filter(a => a.schema === 'loose_at').map(a => a.id);
    expect(cast).toHaveLength(1);
    await t.perform(cast[0]!);
    expect(t.world.one('state', 't__chest')).toBe('t__open');
    expect(t.campaign.offered().filter(a => a.schema === 'loose_at')).toEqual([]);
  });
  it('is a row of its own to one who could pick the lock as well', async () => {
    const t = await Tiny.start(strongroom.replace('Goal false.', 'Initially Assert granted(party, lockwork). Goal false.'),
      { rules: ['world', 'elements'], party: [{ name: 'Aud', raceId: 'human', classId: 'mage', level: 3 }] as never });
    learned(t);
    await t.perform('wait');
    expect(knock(t)).toHaveLength(1);
    expect(t.journey.choices().map(c => c.command)).toContain('change_thing(t__chest_pick)');
  });
  it('is no row where none can cast it', async () => {
    const t = await Tiny.start(strongroom, { rules: ['world', 'elements'],
      party: [{ name: 'Hild', raceId: 'human', classId: 'warrior' }] as never, unread: true });
    await t.perform('wait');
    expect(knock(t)).toEqual([]);
    expect(t.world.one('state', 't__chest')).toBe('t__locked');
  });
});

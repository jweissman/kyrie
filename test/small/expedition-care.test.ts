import { describe, expect, it } from 'bun:test';
import { World } from 'kyr-lang';
import { QuantityCare } from '../../scripts/quantity/care';
import { QuantityCaution } from '../../scripts/quantity/caution';
import { CreatureFacts } from '../../src/campaign/creature-facts';
import { CreatureStore } from '../../src/creature-store';
import { ItemCatalog } from '../../src/item-catalog';
import { LevelDrain } from '../../src/rules/level-drain';
import { Journey } from '../../src/session/journey';
import { PlaySession } from '../../src/session/play-session';
import { Played } from '../support/played';
import { Tiny } from '../support/tiny';

// How the five expeditions' company tends its hurts between trips (OR-11920, scripts/quantity/care.ts): as the page
// shows them, one drained of a level whole at the fewer hit points left to them, and the level asked back of the
// shrine's priest where the purse holds the price. s0's Wenna, eighteen of twenty-five for good, had slept four nights
// before each of two trips and been turned back on both as hurt.
const shrine = (gold: number) => `Module region "The house" {
  Place s1_shrine "the shrine" is room. Company party "You" of 1 at s1_shrine.
  Initially Set quantity(party, gold) to ${gold}.
  Person s1_priest "Branwen" at s1_shrine { Profession priest. Peaceable.
    Offers lodging "a pallet by the fire" for 1 coin. Offers restoring "a restoration" for 100 coin. }
}`;
// A warrior of the third level, one of them taken by the dead, at the most that is left to her, with so much coin:
// what the company does for her at the shrine, and how she stands after it.
const drained = async (gold: number) => {
  const t = await Tiny.start(shrine(gold), { horizon: ['services'], party: [{ name: 'Wenna', raceId: 'human',
    classId: 'warrior', level: 3 }] });
  const kept = t.session.checkpoint(), { save } = kept, wenna = save.creatures[0]!, most = wenna.base.maxHp;
  wenna.state.conditions.push({ id: 'drained', remaining: 1, clock: 'until-removed' });
  wenna.state.hp = most - LevelDrain.perLevel(t.campaign.fighters[0]!);
  save.state.world = CreatureFacts.project(new World(save.module, save.state.world), save.definition!.actors,
    new CreatureStore(ItemCatalog.of(save.module.catalog), save.creatures)).snapshot;
  const s = PlaySession.resume(kept), done: string[] = [], before = s.campaign.fighters[0]!;
  await QuantityCare.tend(s, { ids: () => Journey.of(s).choices().map(c => c.command), walk: () => Promise.resolve(),
    act: async (_, id) => { done.push(id!.replace(/\(.*/, '')); await Played.perform(s, id!); } });
  const after = s.campaign.fighters[0]!;
  return { done, most, before: [before.hp, before.maxHp], after: [after.hp, after.maxHp] };
};
describe('the expeditions\' care of its hurts', () => {
  it('sleeps no night for one whole at what the dead have left her', async () => {
    const { done, before, most } = await drained(20);
    expect(before[0]).toBe(before[1]!);
    expect(before[1]).toBeLessThan(most);
    expect(done).toEqual([]);
  });
  it('has the level asked back where the purse holds the price, and then the night that fills it', async () => {
    const { done, after, most } = await drained(120);
    expect(done[0]).toBe('take_restoration');
    expect(after).toEqual([most, most]);
    expect(done.filter(d => d === 'take_lodging').length).toBeLessThanOrEqual(1);
  });
});
// A warrior at so many hit points, a draught in her pack, beside a room where something is heard or nothing is: whether
// she is the readier for it, and how she stands.
const heard = async (hp: number, drawable = true) => {
  const t = await Tiny.start(`Module region "The howe" { Place howe "the howe" is site. Place mouth "the mouth" is room within howe.
    Place hall "the hall" is room within howe. Passage low_way "the low way" is passage between mouth and hall.
    Company party "You" of 1 at mouth. Goal false.
    Person hound "the hound" at hall { Role "a hound". Species dog. Numbers 1. Level 1. Temperament territorial. }
    ${drawable ? 'Initially Assert drawable(hound).' : ''} }`, { horizon: ['conflict', 'inhabitants', 'belongings'],
    party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior', gear: ['minor_healing_potion'] } as never] });
  const kept = t.session.checkpoint(), { save } = kept;
  save.creatures[0]!.state.hp = hp;
  save.state.world = CreatureFacts.project(new World(save.module, save.state.world), save.definition!.actors,
    new CreatureStore(ItemCatalog.of(save.module.catalog), save.creatures)).snapshot;
  const s = PlaySession.resume(kept);
  const ready = await QuantityCaution.rally(s, new Set(), id => Played.perform(s, id!));
  return { ready, mended: s.campaign.fighters[0]!.hp > hp, most: s.campaign.fighters[0]!.maxHp };
};
// nuvabefu's warrior turned for home at the stair's head, too hurt to draw out what was there, with the draught that
// she had bought for it still in her pack (OR-13006).
describe('the expeditions\' draught, below', () => {
  it('is drunk by one too hurt to draw out what is heard ahead, before the company turns for home', async () => {
    const { most } = await heard(6);
    expect(await heard(Math.ceil(most * 0.7))).toMatchObject({ ready: true, mended: true });
  });
  it('is kept where nothing is heard ahead, or nobody is hurt', async () => {
    const { most } = await heard(6, false);
    expect(await heard(Math.ceil(most * 0.7), false)).toMatchObject({ ready: false, mended: false });
    expect(await heard(most)).toMatchObject({ ready: false, mended: false });
  });
});

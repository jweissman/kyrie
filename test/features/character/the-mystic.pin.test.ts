import { describe, expect, it } from 'bun:test';
import { Tiny } from '../../support/tiny';
import { Content } from '../../../src/content';
import { ItemCatalog } from '../../../src/item-catalog';
import { Advancement } from '../../../src/rules/advancement';
import { Fighting } from '../../../src/rules/fighting';
import { Callings } from '../../../src/ports/callings';
import { CreatureStore } from '../../../src/creature-store';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Character › The mystic (the owner, 29 November: six
// calling figures, "psionic ('mystic')", the 3.5 SRD's Psion pasted; register OR-2440). A calling of the mind's arts, a
// proof slice of the psion's first three levels in the game's rules: a d6 hit die, no armour, power points by the
// SRD's table (2, 6, 11) and its Intelligence modifier, which every power spends as it says and a long rest gives back
// whole. Made by the engine's own making; a point spent on an act (Inertial Armour, raised between fights); a rest.
const inn = `
  Place p "the shrine" is room at 0, 0.
  Initially Assert restful(p).
  Company party "You" of 1 at p.
  Initially Set quantity(party, rations) to 2.
  Goal false.`;
const party = [{ name: 'Aud', raceId: 'human', classId: 'mystic', traits: ['seer'] }];
const aud = (t: Tiny) => t.campaign.readout.creatures.find(c => c.id === t.campaign.readout.partyIds[0])!;
const points = (level: number, intelligence: number) => [2, 6, 11][level - 1]!
  + Math.max(0, Fighting.statMod(intelligence));
describe('Character › The mystic', () => {
  it('is made with power points, spends one on an act, and has them all back after a long rest', async () => {
    const t = await Tiny.start(inn, { party, horizon: ['care'] });
    const me = aud(t), most = points(1, me.base.intelligence);
    expect([Callings.of('mystic')!.hitDie, me.base.maxMana, me.state.mana]).toEqual([6, most, most]);
    expect(me.base.abilities).toEqual(expect.arrayContaining(['mind_thrust', 'inertial_armor', 'defensive_precognition']));
    await t.perform('field_spell(t__member_party_1,inertial_armor,t__member_party_1)');
    expect(aud(t).state.mana).toBe(most - 1);
    await t.play('Rest six hours');
    expect(aud(t).state.mana).toBe(most);
  });
  it('has the points of its level, to the third', () => {
    const content = new Content('mystic-levels'), made = (level: number) => content.createCreature(ItemCatalog.canon,
      `m${level}`, { raceId: 'human', classId: 'mystic', traits: ['telepath'], level });
    for (const level of [1, 2, 3]) {
      const m = made(level);
      expect(m.base.maxMana).toBe(points(level, m.base.intelligence));
    }
    // A level gained gives the new level's points, every one of them ready.
    const m = made(1);
    m.state.experience = Advancement.threshold(2); m.state.mana = 0;
    Advancement.train(m, 'mystic-levels');
    expect([m.base.level, m.base.maxMana, m.state.mana]).toEqual([2, points(2, m.base.intelligence),
      points(2, m.base.intelligence)]);
  });
  // And the store keeps it, as it keeps what any level brings: a mystic come to her second level at a rest on s0's
  // first hour had thrown "Combat cannot replace generated characteristics", her points the one thing it refused
  // (OR-3024).
  it('keeps the points a level gives in the company it is gained in', () => {
    const store = new CreatureStore(ItemCatalog.canon, [new Content('mystic-store').createCreature(ItemCatalog.canon,
      'aud', { raceId: 'human', classId: 'mystic', traits: ['seer'] })]);
    const lease = store.acquire(['aud']), next = lease.creatures[0]!;
    next.state.experience = Advancement.threshold(2);
    Advancement.train(next, 'mystic-store');
    lease.commit([next], { advancement: true });
    lease.release();
    expect(store.get('aud').base.maxMana).toBe(points(2, next.base.intelligence));
  });
});

import { describe, expect, it } from 'bun:test';
import { Battle } from '../src/battle';
import { Items } from '../src/campaign/items';
import { CombatProjection } from '../src/combat-projection';
import { Content } from '../src/content';
import type { Creature } from '../src/creature';
import { CreatureStore } from '../src/creature-store';
import { Effects } from '../src/effects';
import { ItemCatalog } from '../src/item-catalog';
import type { CombatEvent, Fighter } from '../src/model';
import { CombatPresenter } from '../src/presentation/combat-presenter';
import { WearTold } from '../src/presentation/wear-told';
import { Fighting } from '../src/rules/fighting';
import { HallRules } from '../src/survival/hall-rules';

// A shield is a thing that wears out as the books have things break, by its hardness and hit points (OR-14307, DR-710):
// in the hall, and nowhere else yet.
type Of<T extends CombatEvent['type']> = Extract<CombatEvent, { type: T }>;
const catalog = ItemCatalog.canon;
const bearer = (shield = 'round_shield', hp = 5000): Creature => {
  const made = new Content('shields').createCreature(catalog, 'hero', { raceId: 'human', classId: 'warrior' });
  return { ...made, base: { ...made.base, maxHp: hp }, state: { ...made.state, hp,
    inventory: [...(made.state.inventory ?? []).filter(i => catalog.get(i.definition).slot !== 'shield'),
      { id: 'shield', definition: shield, equipped: true }] } };
};
const foe = (raceId: string): Creature => new Content(`shields:${raceId}`).createCreature(catalog, 'foe', { raceId });
// So many rounds of one who strikes at whoever bears the shield, by the hall's rules.
const struck = (by: string, of = bearer(), rounds = 400): { hero: Fighter; said: CombatEvent[][] } => {
  const hero = CombatProjection.fighter(catalog, of, 'fighters'), other = CombatProjection.fighter(catalog, foe(by), 'goblins');
  const rules = new HallRules(`shields:${by}`, [hero, other]), said: CombatEvent[][] = [];
  for (let n = 0; n < rounds; n++) { rules.does(other, 'melee', 'hero', n); said.push(rules.taken()); }
  return { hero, said };
};
const wears = (said: CombatEvent[][]): Of<'wear'>[] => said.flat().filter((e): e is Of<'wear'> => e.type === 'wear');
const armour = (f: Fighter): number => Fighting.armorClass(Effects.combatant(f));
const bare = (c: Creature): Creature => ({ ...c, state: { ...c.state,
  inventory: c.state.inventory!.filter(i => i.id !== 'shield') } });

describe('a shield in the hall', () => {
  it('has its hardness and hit points from the books, more where it is enchanted, and none where nothing breaks it', () => {
    expect(['round_shield', 'round_shield/plus2', 'aegis_of_eternity', 'plate', 'studded', 'cloth']
      .map(id => catalog.get(id).breaks)).toEqual([{ hardness: 5, hits: 15 }, { hardness: 9, hits: 35 }, undefined,
      { hardness: 10, hits: 35 }, { hardness: 2, hits: 15 }, undefined]);
  });
  it('is harmed only by a blow that it turned by its own bonus, and by what of it gets past its hardness', () => {
    const { said } = struck('ogre_zombie'), worn = said.filter(r => r.some(e => e.type === 'wear'));
    expect(worn.length).toBeGreaterThan(0);
    for (const round of worn) {
      const blow = round.find((e): e is Of<'attack'> => e.type === 'attack')!;
      expect([blow.success, blow.need - blow.die]).toEqual([false, 1]);
    }
    expect(wears(said).reduce((n, e) => n + e.amount, 0)).toBeGreaterThanOrEqual(15);
  });
  it('breaks at the last of its hit points, and its bearer is as they would be without it', () => {
    const of = bearer(), { hero, said } = struck('ogre_zombie', of), last = wears(said).at(-1)!;
    expect(last).toMatchObject({ target: 'hero', item: 'shield', left: 0 });
    expect(armour(hero)).toBe(armour(CombatProjection.fighter(catalog, bare(of), 'fighters')));
    expect(armour(hero)).toBe(armour(CombatProjection.fighter(catalog, of, 'fighters')) + 1);
  });
  it('is not harmed by a rat, whose bite gets past no wood', () => {
    const { said } = struck('rat', undefined, 1000);
    expect(said.flat().some(e => e.type === 'attack' && !e.success)).toBe(true);
    expect(wears(said)).toEqual([]);
  });
});

describe('a shield that was struck', () => {
  it('keeps the hit points it has left as its bearer is kept, and goes on from them', () => {
    const of = bearer(), fighter = CombatProjection.fighter(catalog, of, 'fighters');
    fighter.equipment.bearing!.hits = 6;
    const after = CombatProjection.creature(fighter, of);
    expect(after.state.inventory!.find(i => i.id === 'shield')).toMatchObject({ equipped: true, hits: 6 });
    expect(CombatProjection.fighter(catalog, after, 'fighters').equipment).toMatchObject({ shield: 1, bearing: { hits: 6 } });
  });
  it('is off the arm once broken, and is not put on again, in words; nor is it whole for having been set down', () => {
    const of = bearer(), { hero } = struck('ogre_zombie', of);
    const store = new CreatureStore(catalog, [CombatProjection.creature(hero, of)]);
    const shield = () => store.get('hero').state.inventory!.find(i => i.id === 'shield');
    const refusal = 'The round shield is broken, and gives nothing until it is mended';
    expect(shield()).toMatchObject({ equipped: false, hits: 0 });
    expect(() => Items.equip(store, 'hero', 'shield')).toThrow(refusal);
    Items.drop(store, 'hero', 'shield');
    Items.take(store, 'hero', { id: 'shield', definition: 'round_shield' }, true);
    expect(shield()?.hits).toBe(0);
    expect(shield()?.equipped).toBeFalsy();
  });
  it('is told as it is harmed and as it breaks, and its card says how much it has left', () => {
    const wear = (left: number) => CombatPresenter.format({ type: 'wear', turn: 1, actor: 'foe', target: 'hero',
      detail: 'Round shield', item: 'shield', amount: 4, left }, { you: 'hero', combatants: [], turn: 1, actor: '', outcome: null });
    expect([wear(11), wear(0)]).toEqual(['The blow bites into your round shield.',
      'Your round shield breaks under the blow.']);
    const kind = catalog.get('round_shield');
    expect([{}, { hits: 9 }, { hits: 0 }].map(item => WearTold.says(kind, item))).toEqual([
      'It takes 5 off the harm of each blow it turns, and breaks after 15.',
      'It takes 5 off the harm of each blow it turns, and breaks after 9 more, of 15.',
      'Broken: it guards nothing until it is mended.']);
    expect(WearTold.says(catalog.get('plate'))).toBeUndefined();
  });
});

describe('a shield in a fight by turns', () => {
  it('wears no more than it did', () => {
    const store = new CreatureStore(catalog, [bearer('round_shield', 400), foe('ogre_zombie')]);
    const battle = Battle.encounter(store, [{ creatureId: 'hero', team: 'fighters' },
      { creatureId: 'foe', team: 'goblins' }], { seed: 'shields' });
    while (!battle.state.outcome) { battle.step(battle.chosen()); }
    expect(battle.events.some(e => e.type === 'attack' && e.target === 'hero')).toBe(true);
    expect(wears([[...battle.events]])).toEqual([]);
    expect(store.get('hero').state.inventory!.find(i => i.id === 'shield')).toEqual({ id: 'shield',
      definition: 'round_shield', equipped: true });
  });
});

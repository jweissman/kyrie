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
import { HallCast } from '../src/survival/hall-cast';
import { HallNames } from '../src/survival/hall-names';
import { HallRules } from '../src/survival/hall-rules';
import { HallSelf } from '../src/survival/hall-self';

// A shield is a thing that wears out as the books have things break, by its hardness and hit points (OR-14307, DR-710):
// in the hall, and nowhere else yet. A suit of wood takes one blow and is gone; and Shield, the spell, is a ward of so
// many rounds, and of no count of blows.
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
const wooden = (): Creature => {
  const of = bearer('suit_of_wood'), inventory = of.state.inventory!;
  return { ...of, state: { ...of.state, inventory: inventory.filter(i => i.id === 'shield'
    || catalog.get(i.definition).slot !== 'body') } };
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
  it('is harmed only by a blow that it turned by its own bonus, and by what of it gets past its hardness, one at the least', () => {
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
  it('loses a point to each bite that it turns, though a rat\'s gets past no wood', () => {
    const { said } = struck('rat', undefined, 1000), worn = wears(said);
    expect(worn.map(e => e.left)).toEqual(Array.from({ length: 15 }, (_, n) => 14 - n));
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
      'It breaks after 15 points of harm. A blow it turns does it 5 less harm than it would do you, but never less than 1.',
      'It breaks after 9 more, of 15 points of harm. A blow it turns does it 5 less harm than it would do you, but never less than 1.',
      'Broken: it guards nothing until it is mended.']);
    expect(WearTold.says(catalog.get('plate'))).toBeUndefined();
  });
});

describe('a run in the hall', () => {
  it('keeps what is left of a shield, and is rid of a suit of wood, through a level and a look in the pack', () => {
    const you = HallCast.you([0, 0]), self = new HallSelf(you), { pack } = self, { fighter } = you;
    for (const definition of ['round_shield', 'suit_of_wood']) {
      Items.take(pack.store, HallNames.you, { id: definition, definition });
      expect(pack.wears(definition)).toBeUndefined();
    }
    self.reads();
    fighter.equipment.bearing!.hits = 6; (fighter.spent ??= []).push('suit_of_wood');
    self.rises();
    expect([fighter.equipment.bearing?.hits, fighter.equipment.spares]).toEqual([6, undefined]);
    fighter.equipment.bearing!.hits = 0;
    self.rests(); self.reads();
    expect(pack.things.filter(i => ['round_shield', 'suit_of_wood'].includes(i.definition)))
      .toEqual([{ id: 'round_shield', definition: 'round_shield', equipped: false, hits: 0 }]);
    expect(fighter.equipment.shield).toBeUndefined();
  });
});

describe('a suit of wood', () => {
  it('takes the whole of the first blow that lands, and of no other, and is gone from what its wearer has', () => {
    const of = wooden(), { hero, said } = struck('ogre_zombie', of, 40), landed = said.filter(r =>
      r.some(e => e.type === 'attack' && e.success));
    expect(landed[0]!.some(e => e.type === 'spared')).toBe(true);
    expect(landed.map(r => r.some(e => e.type === 'damage'))).toEqual(landed.map((_, n) => n > 0));
    expect(landed.length).toBeGreaterThan(2);
    expect(CombatProjection.creature(hero, of).state.inventory!.some(i => i.definition === 'suit_of_wood')).toBe(false);
  });
  it('does the same in a fight by turns, and is told as it flies apart', () => {
    const store = new CreatureStore(catalog, [wooden(), foe('ogre_zombie')]);
    const battle = Battle.encounter(store, [{ creatureId: 'hero', team: 'fighters' },
      { creatureId: 'foe', team: 'goblins' }], { seed: 'wood' });
    while (!battle.state.outcome) { battle.step(battle.chosen()); }
    const spared = battle.events.filter(e => e.type === 'spared');
    expect(spared).toHaveLength(1);
    expect(CombatPresenter.format(spared[0]!, { ...battle.state, you: 'hero' }))
      .toBe('Your suit of wood takes the blow whole, and flies apart.');
    expect(store.get('hero').state.inventory!.some(i => i.definition === 'suit_of_wood')).toBe(false);
  });
});

describe('Shield, the spell, in the hall', () => {
  it('is four points of armour for ten rounds of a first level, whatever strikes its caster, and then is gone', () => {
    const mage = CombatProjection.fighter(catalog, new Content('shields').createCreature(catalog, 'hero',
      { raceId: 'human', classId: 'mage' }), 'fighters'), other = CombatProjection.fighter(catalog, foe('rat'), 'goblins');
    Object.assign(mage, { hp: 5000, maxHp: 5000 });
    const rules = new HallRules('ward', [mage, other]), was = armour(mage), is: number[] = [];
    rules.does(mage, 'force_shield', 'hero', 0);
    for (let n = 0; n < 12; n++) {
      is.push(was - armour(mage));
      for (let k = 0; k < 5; k++) { rules.does(other, 'melee', 'hero', k); }
      rules.passes();
    }
    expect(is).toEqual([...Array<number>(10).fill(4), 0, 0]);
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

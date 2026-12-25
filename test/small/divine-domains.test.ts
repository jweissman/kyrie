import { describe, expect, it } from 'bun:test';
import { ContentCycles } from '../../scripts/census/cycles';
import { Battle } from '../../src/arena';
import { FieldUse } from '../../src/campaign/field-use';
import { Canon } from '../../src/canon/canon';
import { CombatProjection } from '../../src/combat-projection';
import { Content } from '../../src/content';
import { CreatureStore } from '../../src/creature-store';
import { FirstSpells } from '../../src/creation/first-spells';
import { ItemCatalog } from '../../src/item-catalog';
import { SpellSchools } from '../../src/presentation/spell-schools';
import { Advancement } from '../../src/rules/advancement';
import { Creation } from '../../src/rules/creation';
import { Spellcasting } from '../../src/rules/spellcasting';
import { SpellSelection } from '../../src/rules/spell-selection';

const content = new Content('the cloister');
const catalog = ItemCatalog.canon;
const cycles = ContentCycles.file().cycles;
const ways = Canon.classes.cleric!.specializations!;
const orders = Object.entries(Canon.domains).map(([name, d]) => {
  const domain = d.spellDomain ?? name;
  const way = ways.find(id => Canon.traits[id]?.spellAccess?.domain === domain)!;
  const prayers = ContentCycles.members(cycles[domain + '_ladder']!).map(([, ids]) => ids[0]!);
  return { name, domain, way, prayers };
});
// Make the same choices as the creation page, then spend the prayers earned in play.
const trained = (way: string, prayers: string[]) => {
  const spells = FirstSpells.picks(way, FirstSpells.own('cleric'));
  const priest = content.createCreature(catalog, 'cleric', { classId: 'cleric', raceId: 'human', traits: [way], spells });
  priest.state.experience = Advancement.threshold(17);
  Advancement.train(priest, way);
  for (const id of prayers.slice(1)) {
    if (!Spellcasting.known(priest).includes(id)) { Advancement.learn(priest, id); }
  }
  return priest;
};
const priests = new Map(orders.map(({ domain, way, prayers }) => [domain, trained(way, prayers)]));
const cast = (id: string, wisdom = 10, wards: string[] = []) => {
  const domain = Canon.abilities[id]!.spell!.domain!;
  const priest = CombatProjection.fighter(catalog, priests.get(domain)!, 'fighters');
  const slots = [...priest.slots!];
  const actor = { ...priest, wisdom: 24, dexterity: 60, hp: 200, maxHp: 800 };
  const ally = { ...content.character('warrior', 'ally', 'fighters'), maxHp: 500, hp: 100 };
  const enemy = { ...content.character('warrior', 'foe', 'goblins'), hp: 500, maxHp: 500, wisdom,
    statuses: wards.map(status => ({ id: status, remaining: 5 })) };
  const b = new Battle({ id, combatants: [actor, ally, enemy], abilities: Content.abilities }, id, 40);
  for (let i = 0; i < 12 && b.state.actor !== actor.id; i++) { b.step(b.chosen()); }
  const commands = b.legalCommands().filter(c => c.ability === id);
  expect(commands.length, id).toBeGreaterThan(0);
  const events = b.step(commands.find(c => c.target === ally.id) ?? commands[0]!);
  const fighters = b.state.combatants, caster = fighters.find(f => f.id === actor.id)!;
  const level = Spellcasting.levelOf(id);
  expect(caster.slots, id).toEqual(slots.map((n, i) => n - Number(i + 1 === level)));
  return { events, fighters, caster };
};
const outside = (domain: string, ability: string, conditions: string[] = []) => {
  const priest = structuredClone(priests.get(domain)!);
  const scout = content.createCreature(catalog, 'scout', { classId: 'warrior', raceId: 'human' });
  scout.state.hp = 1;
  scout.state.conditions = conditions.map(id => ({ id, remaining: 10, clock: 'world-time' }));
  const store = new CreatureStore(catalog, [priest, scout]);
  FieldUse.perform(store, ['cleric', 'scout'], { ability, caster: 'cleric', target: 'scout', seed: ability });
  return store.get('scout').state;
};

describe('prayers of the eighteen domains', () => {
  it('gives each faith its sign and ten prayers through the ninth level', () => {
    expect(new Set(orders.map(o => o.way))).toEqual(new Set(ways));
    const seen = new Set<string>();
    for (const { name, domain, way, prayers } of orders) {
      const plan = SpellSelection.plan(Canon.traits[way]!);
      expect(SpellSchools.domain(name), name).toBe(way);
      expect(prayers).toHaveLength(10);
      for (const [level, id] of prayers.entries()) {
        seen.add(id);
        expect(SpellSchools.emblem(id), id).toBe(way);
        expect(Creation.spellbook('divine', level, domain), id).toContain(id);
        if (!level) { expect(plan.cantrips).toContain(id); }
        else if (level <= 3) { expect(plan.levels[level - 1]!.restricted).toContain(id); }
      }
    }
    expect(seen.size).toBe(180);
  });
  it('lets each cleric learn and cast a prayer of every level with the slots earned', () => {
    for (const { prayers } of orders) {
      for (const id of prayers) {
        expect(cast(id).events.some(e => e.type === 'action' && e.command.ability === id), id).toBe(true);
      }
    }
  });
  it('sends the Mint’s dead to fight beside the priest', () => {
    for (const [id, kind, count] of [['the_widows_bell', 'toll_widow', 1], ['the_funeral_levy', 'pay_guard', 3]] as const) {
      const called = cast(id).fighters.filter(f => f.summoner === 'cleric');
      expect(called.map(f => [f.raceId, f.team])).toEqual(Array(count).fill([kind, 'fighters']));
    }
  });
  it('lets a scout work locks unseen and draws the poison out before a second bite', () => {
    const scout = outside('trickery', 'the_burglars_blessing');
    expect(scout.conditions.map(s => [s.id, s.clock, s.remaining])).toEqual([
      ['unbarring', 'world-time', 6], ['unremarked', 'world-time', 6]]);
    const healed = outside('life', 'bitter_milk', ['centipede_venom', 'numbed']);
    expect(healed.conditions).toEqual([]);
    expect(healed.hp).toBeGreaterThan(1);
  });
  it('keeps all three wards on a successful Will save and strips them on failure', () => {
    const wards = ['minor_warded', 'warded', 'major_warded'];
    for (const wisdom of [1, 100]) {
      const { events, fighters } = cast('the_counterseal', wisdom, wards);
      const foe = fighters.find(f => f.id === 'foe')!;
      expect(events.filter(e => e.type === 'save' && e.kind === 'will')).toHaveLength(1);
      expect(foe.statuses.filter(s => wards.includes(s.id)).map(s => s.id)).toEqual(wisdom === 1 ? [] : wards);
    }
  });
  it('wards the company before the thunder strikes both sides', () => {
    const { events } = cast('judgment_of_the_peaks');
    const hits = events.flatMap(e => e.type === 'damage' && e.damageType === 'sonic'
      ? [[e.target, e.modifiers?.resistance]] : []);
    expect(hits).toEqual([['cleric', 0.5], ['ally', 0.5], ['foe', 0]]);
  });
});

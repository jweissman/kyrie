import { describe, expect, it } from 'bun:test';
import { Battle } from '../src/arena';
import { Content } from '../src/content';
import { Amounts } from '../src/rules/amounts';
import { Positions } from '../src/rules/positions';
import { SpellLines } from '../src/presentation/spell-lines';
import { Creation } from '../src/rules/creation';
import { ItemCatalog } from '../src/item-catalog';
import type { CombatEvent, Fighter } from '../src/model';

// Burning Hands and Fireball, the SRD's
// (doc/architecture/mission-22/srd-proving-cases.md (archived: docs-prune-2026-12-28), case 12), at the SRD's
// levels by the spell draw by rank (case 11): Burning Hands first level, 1d4 fire a casting level to five, a cone;
// Fireball third, 1d6 a casting level to ten, a burst; each a Reflex save for half at the SRD's difficulty and half the
// casting level. Lightning Bolt goes to the third level with them. This spec is their play-identity test.
const c = new Content('elementals');
const spell = (id: string) => Content.abilities.find(a => a.id === id)!;
const amount = (id: string) => { const e = spell(id).effects[0]!; return e.kind === 'damage' && e.amount.kind === 'deem' ? e.amount.expression : ''; };
const dc = (id: string, at: Record<string, number>) => {
  const s = spell(id).effects[0]!.save!; return Amounts.mean(s.difficulty.kind === 'deem' ? s.difficulty.expression : '', at);
};
const hardy = (f: Fighter, level = 7): Fighter => ({ ...f, level, hp: 500, maxHp: 500 });
const bow = (f: Fighter): Fighter => ({ ...f, equipment: { ...f.equipment, weapon: ItemCatalog.canon.weapon('shortbow') } });
const caster = (id: string, tier: number): Fighter => {
  const level = Math.max(7, 2 * tier - 1), slots = Array.from({ length: tier }, (_, i) => i === tier - 1 ? 1 : 0);
  return { ...hardy(c.character('mage', 'mage', 'fighters'), level), intelligence: 16, abilities: [id], maxSlots: slots,
    slots: [...slots], prepared: slots.map(n => n ? [id] : []), ready: slots.map(n => n ? [id] : []) };
};
const company = (id: string, tier: number, g2: Partial<Fighter> = {}) => [hardy(c.character('warrior', 'warrior', 'fighters')),
  caster(id, tier), hardy(c.character('warrior', 'g1', 'goblins')), { ...hardy(c.character('warrior', 'g2', 'goblins')), ...g2 },
  bow(hardy(c.character('ranger', 'archer', 'goblins', 'goblin')))];
const cast = (id: string, tier: number, seed = 'press', g2: Partial<Fighter> = {}) => {
  const b = new Battle({ id: 'elementals', combatants: company(id, tier, g2), abilities: Content.abilities }, seed, 200);
  for (let i = 0; i < 40 && b.state.actor !== 'mage'; i++) {
    b.step(b.legalCommands().find(x => x.ability === 'wait') ?? b.chosen());
  }
  const events = b.step(b.legalCommands().find(x => x.ability === id && x.target === 'g1')!);
  return { events, slots: b.state.combatants.find(f => f.id === 'mage')!.slots };
};
const burns = (events: CombatEvent[]) => events.flatMap(e => e.type === 'damage' && e.damageType === 'fire' ? [e] : []);
const fire = (events: CombatEvent[]) => burns(events).map(e => e.target);
const saves = (events: CombatEvent[]) => events.flatMap(e => e.type === 'save' && !e.against ? [[e.kind, e.difficulty]] : []);
const saved = (events: CombatEvent[]) => new Map(events.flatMap(e => e.type === 'save' && !e.against ? [[e.target, e.success]] : []));
describe('Gravity Well, a Kyr evocation', () => {
  it('Gravity Well catches allies and foes, using one save for harm and falling', () => {
    expect(Creation.spellbook('arcane', 3, 'evocation')).toContain('gravity_well');
    const seen = new Set<boolean>();
    for (const seed of ['gravity-a', 'gravity-b', 'gravity-c', 'gravity-d']) {
      const { events, slots } = cast('gravity_well', 3, seed);
      const savesMade = events.flatMap(event => event.type === 'save' && event.kind === 'fortitude' ? [event] : []);
      expect(savesMade.map(event => event.target).sort()).toEqual(['g1', 'g2', 'warrior']);
      const damage = events.flatMap(event => event.type === 'damage' && event.damageType === 'force' ? [event] : []);
      expect(damage.map(event => event.target).sort()).toEqual(['g1', 'g2', 'warrior']);
      for (const save of savesMade) {
        const hit = damage.find(event => event.target === save.target)!;
        expect(!!hit.modifiers?.halfSave).toBe(save.success);
        expect(events.some(event => event.type === 'status' && event.detail === 'prone' && event.target === save.target))
          .toBe(!save.success);
        seen.add(save.success);
      }
      expect(slots![2]).toBe(0);
    }
    expect(seen).toEqual(new Set([false, true]));
  });
});

describe('Burning Hands and Fireball, by the SRD\'s numbers', () => {
  it('stand at the SRD\'s levels, Lightning Bolt with Fireball, in the pools a mage draws from', () => {
    expect(['burning_hands', 'fireball', 'lightning_bolt'].map(id => spell(id).spell!.level)).toEqual([1, 3, 3]);
    expect(Creation.spellbook('arcane', 1, 'evocation')).toContain('burning_hands');
    expect(Creation.spellbook('arcane', 3, 'evocation')).toEqual(expect.arrayContaining(['fireball', 'lightning_bolt']));
  });
  it('throw a die a casting level to their caps, saved against at the SRD\'s difficulty and half the casting level', () => {
    const mean = (id: string, levels: number[]) =>
      levels.map(level => Amounts.mean(amount(id), { castingLevel: level }));
    expect(mean('burning_hands', [1, 4, 5, 6, 10, 20])).toEqual([2.5, 10, 12.5, 12.5, 12.5, 12.5]);
    expect(mean('fireball', [1, 5, 9, 10, 11, 20])).toEqual([3.5, 17.5, 31.5, 35, 35, 35]);
    expect([dc('burning_hands', { castingLevel: 1, castingScore: 16, bonusSpellDC: 0 }),
      dc('fireball', { castingLevel: 5, castingScore: 16, bonusSpellDC: 0 })]).toEqual([14, 18]);
  });
  it('Burning Hands is a cone and Fireball a burst: aimed into the press, both catch the company\'s own warrior', () => {
    expect([Positions.area(spell('burning_hands')), Positions.area(spell('fireball'))]).toEqual(['cone', 'burst']);
    for (const [id, tier] of [['burning_hands', 1], ['fireball', 3]] as const) {
      const { events, slots } = cast(id, tier);
      expect(fire(events).sort()).toEqual(['g1', 'g2', 'warrior']);
      expect(saves(events).every(([kind]) => kind === 'reflex')).toBe(true);
      expect(slots!.every(n => n === 0)).toBe(true);
    }
  });
  it('halve for whoever saves and not for whoever fails, the save made at the caster\'s difficulty, alike on a replay', () => {
    for (const [id, tier, difficulty] of [['burning_hands', 1, 17], ['fireball', 3, 19]] as const) {
      const seen = new Set<boolean>();
      for (const seed of ['a', 'b', 'c', 'd', 'e', 'f']) {
        const { events } = cast(id, tier, seed), by = saved(events);
        expect(saves(events).every(([, dc]) => dc === difficulty)).toBe(true);
        for (const e of burns(events)) {
          expect(e.type === 'damage' && !!e.modifiers?.halfSave).toBe(by.get(e.target)!);
          seen.add(by.get(e.target)!);
        }
        expect(cast(id, tier, seed).events).toEqual(events);
      }
      expect([...seen].sort()).toEqual([false, true]);
    }
  });
  it('keep a ward against fire through the ordinary pipeline', () => {
    for (const [id, tier] of [['burning_hands', 1], ['fireball', 3]] as const) {
      const warded = burns(cast(id, tier, 'a', { statuses: [{ id: 'fireproof', remaining: 10 }] }).events).find(e => e.target === 'g2')!;
      expect(warded.type === 'damage' && warded.modifiers?.resistance).toBeGreaterThan(0);
    }
  });
  it('are said as they are rolled, and their aim names whom they would catch', () => {
    expect(SpellLines.of(spell('burning_hands'))).toBe('1d4 per caster level, to 5d4 fire to every foe');
    expect(SpellLines.of(spell('fireball'))).toBe('1d6 per caster level, to 10d6 fire to every foe');
    for (const [id, tier] of [['burning_hands', 1], ['fireball', 3]] as const) {
      const { events } = cast(id, tier), all = company(id, tier), mage = all.find(f => f.id === 'mage')!;
      expect(Positions.caught(mage, 'g1', Positions.area(spell(id))!, all).map(f => f.id).sort()).toEqual(fire(events).sort());
    }
  });
});

describe('Delayed Blast Fireball, by the SRD\'s numbers', () => {
  it('is a seventh-level evocation with a 20d6 cap and the SRD saving difficulty', () => {
    expect(spell('delayed_blast_fireball').spell).toEqual({ subschool: 'fire',
      descriptors: ['fire'],
      tradition: 'arcane', level: 7, school: 'evocation', resistance: true,
    });
    expect(Creation.spellbook('arcane', 7, 'evocation')).toContain('delayed_blast_fireball');
    expect(Positions.area(spell('delayed_blast_fireball'))).toBe('burst');
    expect(amount('delayed_blast_fireball')).toBe('roll(cappedLevel(20), 6)');
    expect([7, 10, 20, 25].map(castingLevel => Amounts.mean(amount('delayed_blast_fireball'), { castingLevel })))
      .toEqual([24.5, 35, 70, 70]);
    expect(dc('delayed_blast_fireball', { castingLevel: 13, castingScore: 16, bonusSpellDC: 0 })).toBe(26);
  });
  it('bursts at once, catches the area, halves on Reflex, and spends a seventh-level slot', () => {
    const { events, slots } = cast('delayed_blast_fireball', 7, 'delayed');
    expect(fire(events).sort()).toEqual(['g1', 'g2', 'warrior']);
    expect(saves(events).every(([kind, difficulty]) => kind === 'reflex' && difficulty === 26)).toBe(true);
    expect(slots!.at(-1)).toBe(0);
  });
});

import { describe, expect, it } from 'bun:test';
import { Battle } from '../src/arena';
import { Content } from '../src/content';
import { Expressions } from '../src/rules/expressions';
import { SpellLines } from '../src/presentation/spell-lines';
import { Creation } from '../src/rules/creation';
import { Effects } from '../src/effects';
import { Fighting } from '../src/rules/fighting';
import type { CombatEvent, Fighter } from '../src/model';

// Magic Missile, the SRD's (doc/architecture/mission-21/rules/magic-missile.md (archived: docs-prune-2026-12-28)): a
// missile at the first casting level
// and one more for every two past it, to five; each 1d4+1 force, dealt and told on its own; every one at the foe
// chosen, passing to the next standing as it falls; the slot spent once. This spec is its play-identity test.
const c = new Content('magic-missile');
const missile = Content.abilities.find(a => a.id === 'magic_missile')!;
const count = (level: number) => new Expressions('mm').number(missile.effects[0]!.count!.kind === 'deem'
  ? missile.effects[0]!.count!.expression : '0', { castingLevel: level });
const mage = (level: number): Fighter => ({ ...c.character('mage', 'mage', 'fighters'), level, hp: 99, maxHp: 99,
  abilities: ['magic_missile'], maxSlots: [1], slots: [1], prepared: [['magic_missile']], ready: [['magic_missile']] });
const foe = (id: string, hp: number): Fighter => ({ ...c.character('warrior', id, 'goblins'), hp, maxHp: hp });
const volley = (level: number, foes: Fighter[], seed = 'mm') => {
  const b = new Battle({ id: 'mm', combatants: [mage(level), ...foes], abilities: Content.abilities }, seed, 200);
  for (let i = 0; i < 40 && b.state.actor !== 'mage'; i++) {
    b.step(b.legalCommands().find(x => x.ability === 'wait') ?? b.chosen());
  }
  const before = b.state.combatants.find(f => f.id === 'mage')!.slots!.slice();
  const events = b.step(b.legalCommands().find(x => x.ability === 'magic_missile' && x.target === foes[0]!.id)!);
  return { events, before, after: b.state.combatants.find(f => f.id === 'mage')!.slots! };
};
const struck = (events: CombatEvent[]) => events.flatMap(e => e.type === 'damage' && e.damageType === 'force'
  ? [{ target: e.target, rolled: e.rolled }] : []);
describe('Magic Missile', () => {
  it('Scorching Ray rolls a separate ranged touch for each ray and spends one slot', () => {
    const ray = Content.abilities.find(ability => ability.id === 'scorching_ray')!;
    const effect = ray.effects[0]!;
    if (effect.count?.kind !== 'deem') { throw new Error('Scorching Ray must count its rays'); }
    const expressions = new Expressions('rays');
    expect([1, 3, 6, 7, 10, 11, 20].map(castingLevel =>
      expressions.number(effect.count!.kind === 'deem' ? effect.count!.expression : '', { castingLevel })))
      .toEqual([1, 1, 1, 2, 2, 3, 3]);
    expect(Creation.spellbook('arcane', 2, 'evocation')).toContain('scorching_ray');
    let hits = 0, misses = 0;
    for (const seed of ['ray-a', 'ray-b', 'ray-c', 'ray-d']) {
      const caster = { ...mage(11), dexterity: 10, abilities: ['scorching_ray'], maxSlots: [0, 1], slots: [0, 1],
        prepared: [[], ['scorching_ray']], ready: [[], ['scorching_ray']] };
      const target = { ...foe('target', 300), abilities: ['wait'] };
      const b = new Battle({ id: 'scorching-ray', combatants: [caster, target], abilities: Content.abilities }, seed, 200);
      for (let turn = 0; turn < 30 && b.state.actor !== 'mage'; turn++) {
        b.step(b.legalCommands().find(command => command.ability === 'wait') ?? b.chosen());
      }
      const events = b.step({ actor: 'mage', ability: 'scorching_ray', target: 'target' });
      const rays = events.filter(event => event.type === 'attack' && event.touch === 'ranged');
      const damage = events.filter(event => event.type === 'damage' && event.damageType === 'fire');
      expect(rays).toHaveLength(3);
      expect(damage).toHaveLength(rays.filter(ray => ray.type === 'attack' && ray.success).length);
      expect(damage.every(event => event.type === 'damage' && event.rolled >= 4 && event.rolled <= 24)).toBe(true);
      expect(b.state.combatants.find(fighter => fighter.id === 'mage')!.slots).toEqual([0, 0]);
      hits += damage.length; misses += rays.length - damage.length;
    }
    expect(hits).toBeGreaterThan(0);
    expect(misses).toBeGreaterThan(0);
  });
  it('Scorching Ray spends True Strike on the first ray and checks spell resistance once per target', () => {
    let checked = 0;
    for (const seed of ['ray-sr-a', 'ray-sr-b', 'ray-sr-c', 'ray-sr-d']) {
      const caster = { ...mage(11), dexterity: 16, abilities: ['scorching_ray'], maxSlots: [0, 1], slots: [0, 1],
        prepared: [[], ['scorching_ray']], ready: [[], ['scorching_ray']],
        statuses: [{ id: 'true_strike_focus', remaining: 2 }] };
      const target = { ...c.creature('pixie', 'target', 'goblins', 1), hp: 300, maxHp: 300, abilities: ['wait'] };
      const b = new Battle({ id: 'ray-resistance', combatants: [caster, target], abilities: Content.abilities },
        seed, 200);
      for (let turn = 0; turn < 30 && b.state.actor !== 'mage'; turn++) {
        b.step(b.legalCommands().find(command => command.ability === 'wait') ?? b.chosen());
      }
      const before = b.state.combatants.find(fighter => fighter.id === 'mage')!;
      const stats = Effects.combatant(before);
      const base = Fighting.toHit({ ...stats,
        modifiers: { ...stats.modifiers, toHit: (stats.modifiers.toHit ?? 0) - 20 },
        weapon: { ...stats.weapon, missile: true } });
      const events = b.step({ actor: 'mage', ability: 'scorching_ray', target: 'target' });
      const rays = events.flatMap(event => event.type === 'attack' && event.touch === 'ranged' ? [event] : []);
      expect(rays.map(ray => ray.toHit)).toEqual([base + 20, base, base]);
      const checks = events.flatMap(event => event.type === 'resist' && event.target === 'target' ? [event] : []);
      expect(checks.length).toBe(rays.some(ray => ray.success) ? 1 : 0);
      if (checks.length) {
        checked++;
        if (!checks[0]!.success) {
          expect(events.some(event => event.type === 'damage' && event.target === 'target')).toBe(false);
        }
      }
      expect(b.state.combatants.find(fighter => fighter.id === 'mage')!.statuses
        .some(status => status.id === 'true_strike_focus')).toBe(false);
    }
    expect(checked).toBeGreaterThan(0);
  });
  it('flies a missile at the first casting level and one more for every two past it, to five', () => {
    expect([1, 2, 3, 4, 5, 7, 8, 9, 10, 20].map(count)).toEqual([1, 1, 2, 2, 3, 4, 4, 5, 5, 5]);
  });
  it('strikes the one foe chosen with every missile, each its own 1d4+1, and spends the slot once', () => {
    const { events, before, after } = volley(5, [foe('g1', 90), foe('g2', 90)]);
    const hits = struck(events);
    expect(hits.map(h => h.target)).toEqual(['g1', 'g1', 'g1']);
    expect(hits.every(h => h.rolled >= 2 && h.rolled <= 5)).toBe(true);
    expect([before, after]).toEqual([[1], [0]]);
  });
  it('passes a missile still to come to the next foe standing when the chosen falls, alike on a replay', () => {
    const first = volley(9, [foe('g1', 1), foe('g2', 90), foe('g3', 90)]);
    expect(struck(first.events).map(h => h.target)).toEqual(['g1', 'g2', 'g2', 'g2', 'g2']);
    expect(volley(9, [foe('g1', 1), foe('g2', 90), foe('g3', 90)]).events).toEqual(first.events);
  });
  it('is said as it is rolled', () => {
    expect(SpellLines.of(missile)).toBe('1d4+1 force to one foe, once at the first level, five times by the ninth');
  });
});

describe('dividing a volley', () => {
  it('alternates the same shots between two visible foes for one slot', () => {
    for (const [id, tier, shots] of [['magic_missile', 1, 5], ['scorching_ray', 2, 3]] as const) {
      const caster = { ...mage(11), dexterity: 90, abilities: [id], maxSlots: [1, 1], slots: [1, 1],
        prepared: [[id], [id]], ready: [[id], [id]] };
      const hidden = foe('hidden', 200);
      hidden.statuses.push({ id: 'greater_invisible', remaining: 5 });
      const b = new Battle({ id, combatants: [caster, hidden, foe('first', 200), foe('chosen', 200)],
        abilities: Content.abilities }, 'split', 200);
      const split = b.legalCommands().find(x => x.ability === id + '__split' && x.target === 'chosen');
      expect(split).toBeDefined();
      const events = b.step(split!);
      const targets = events.flatMap(e => e.type === (tier === 1 ? 'damage' : 'attack') ? [e.target] : []);
      expect(targets).toEqual(['chosen', 'first', 'chosen', 'first', 'chosen'].slice(0, shots));
      expect(b.state.combatants.find(f => f.id === 'mage')!.slots![tier - 1]).toBe(0);
    }
  });
  it('omits the split when there is only one missile or one enemy', () => {
    for (const level of [1, 9]) {
      const foes = level === 1 ? [foe('a', 100), foe('b', 100)] : [foe('a', 100)];
      const b = new Battle({ id: 'alone', combatants: [{ ...mage(level), dexterity: 90 }, ...foes],
        abilities: Content.abilities }, 'split');
      expect(b.legalCommands().some(c => c.ability.endsWith('__split'))).toBeFalse();
    }
  });
});

import { describe, expect, it } from 'bun:test';
import { adept, trial } from './support/spell-trial';
import { Battle } from '../src/arena';
import { Canon } from '../src/canon/canon';
import { Content } from '../src/content';
import { Effects, type EffectContext } from '../src/effects';
import { Expressions } from '../src/rules/expressions';
import { Defenses } from '../src/rules/defenses';
import { DefenseTelling } from '../src/presentation/defense-telling';
import { ModifierSet } from '../src/rules/modifiers';
import type { CombatEvent, Fighter } from '../src/model';

// Resist Energy against fire by the SRD's resolution
// (doc/architecture/mission-22/srd-proving-cases.md (archived: docs-prune-2026-12-28), case 38),
// Resist Fire grants flat resistance by caster level. The best flat resistance applies once per hit.
const c = new Content('resist-energy'), physical = Canon.rules.physicalDamage;
const resist = Content.abilities.find(a => a.id === 'resist_fire')!;
const hardy = (f: Fighter): Fighter => ({ ...f, level: 3, hp: 300, maxHp: 300 });
const cleric = (): Fighter => ({ ...hardy(c.character('cleric', 'cleric', 'fighters')), abilities: ['resist_fire'],
  maxSlots: [0, 1], slots: [0, 1], prepared: [[], ['resist_fire']], ready: [[], ['resist_fire']] });
const fire = (amount: number, statuses: string[]) => Defenses.mitigate({ amount, bonus: 0, type: 'fire', physical },
  ModifierSet.sum(statuses.map(s => Canon.conditions[s]!.modifiers ?? {}))).amount;
describe('Resist Energy against fire, by the SRD\'s resolution', () => {
  it('is a second-level abjuration of Life, on a creature, for ten minutes a level', () => {
    expect(resist.spell).toEqual({ willingAllies: true, resistance: true,
      subschool: 'warding', tradition: 'divine', level: 2, domain: 'life', school: 'abjuration' });
    expect(resist.effects).toEqual([{ kind: 'apply', status: 'fire_resistant',
      amount: expect.objectContaining({ kind: 'deem' }),
      duration: { kind: 'deem', expression: '100 * #castingLevel' }, target: 'creature', onResist: 'negate' }]);
  });
  it('uses the caster level for the fire ward in either spellbook', () => {
    for (const [level, amount] of [[3, 10], [6, 10], [7, 20], [10, 20], [11, 30], [20, 30]] as const) {
      for (const id of ['resist_fire_arcane', 'resist_fire']) {
        const caster = id === 'resist_fire' ? { ...cleric(), level } : adept([id], level);
        const ally = { ...hardy(c.character('warrior', 'ally', 'fighters')), level: 1 };
        const { cast, context } = trial(caster, [ally]);
        cast(id, ally.id);
        expect(Effects.damage(ally, { amount: 40, type: 'fire', triggers: false }, context)).toBe(40 - amount);
      }
    }
  });
  it('spends Protection from Fire before Resist Fire resumes, in either order', () => {
    for (const first of [true, false]) {
      const who = cleric(), context = trial(who, []).context;
      context.expressions = new Expressions('wards');
      context.castingLevel = 3;
      const wards = ['fire_resistant', 'protected_from_fire'];
      for (const status of first ? wards : wards.reverse()) {
        Effects.condition({ kind: 'apply', status, target: 'self', duration: 10 }, who, context);
      }
      const fireHit = () => Effects.damage(who, { amount: 25, type: 'fire', triggers: false }, context);
      expect(fireHit()).toBe(0);
      expect(who.statuses.find(s => s.id === 'protected_from_fire')?.absorbs).toEqual({ fire: 11 });
      expect(fireHit()).toBe(14);
      expect(fireHit()).toBe(15);
    }
  });
  it('takes ten off each blow of fire, after any fraction, the better of two and never both', () => {
    expect([fire(14, ['fire_resistant']), fire(7, ['fire_resistant']), fire(14, [])]).toEqual([4, 0, 14]);
    expect(fire(30, ['fire_resistant', 'fireproof'])).toBe(5);
    expect(ModifierSet.sum([{ resist: { fire: 10 } }, { resist: { fire: 5, cold: 5 } }]).resist)
      .toEqual({ fire: 10, cold: 5 });
    expect(Defenses.mitigate({ amount: 14, bonus: 0, type: 'cold', physical },
      Canon.conditions.fire_resistant!.modifiers ?? {}).amount).toBe(14);
  });
  it('is cast on a companion, and a burn that lands on them comes to ten less, told as held off', () => {
    const b = new Battle({ id: 'resist', combatants: [cleric(), hardy(c.character('warrior', 'warrior', 'fighters')),
      hardy(c.character('warrior', 'g1', 'goblins'))], abilities: Content.abilities }, 'resist', 200);
    for (let i = 0; i < 40 && b.state.actor !== 'cleric'; i++) {
      b.step(b.legalCommands().find(x => x.ability === 'wait') ?? b.chosen());
    }
    expect(b.legalCommands().filter(x => x.ability === 'resist_fire').map(x => x.target).sort())
      .toEqual(['cleric', 'g1', 'warrior']);
    b.step(b.legalCommands().find(x => x.ability === 'resist_fire' && x.target === 'warrior')!);
    const warrior = b.state.combatants.find(f => f.id === 'warrior')!;
    expect(warrior.statuses.find(s => s.id === 'fire_resistant')?.remaining).toBe(300);
    const events: CombatEvent[] = [], before = warrior.hp;
    Effects.damage(warrior, { amount: 13, type: 'fire' }, { fighters: b.state.combatants, turn: 1, events,
      content: c, abilities: [], retreat: false, location: null, expressions: new Expressions('resist'),
      source: { id: 'trap', kind: 'trap' } } as EffectContext);
    const burn = events.find(e => e.type === 'damage');
    expect(before - warrior.hp).toBe(3);
    expect(burn?.type === 'damage' && burn.modifiers?.guarded).toEqual([{ defense: 'resistance', amount: 10,
      to: 'fire' }]);
    expect(burn?.type === 'damage' && DefenseTelling.said(burn, 'Wat').join(' ')).toContain('10');
  });
});

import { describe, expect, it } from 'bun:test';
import { Battle } from '../../../src/arena';
import { Content } from '../../../src/content';
import { Traits } from '../../../src/ports/traits';
import { SpellSelection } from '../../../src/rules/spell-selection';
import type { CombatEvent, Fighter } from '../../../src/model';
import abilities from '../../../data/catalog/orsino/abilities.json';

// Orsino's lightning that leaps (its cascade) runs by Kyr's chain (src/rules/chain.ts), as Chain Lightning's does:
// Static Shock, Shock Pulse, Bolt and Electric Arc had been refused, so a stormcaller and an evoker, who know every
// cantrip of their domain or school, went without them (the content-wiring audit's second rank, 3 December).
const c = new Content('storm-leaps');
type Entry = { unsupported?: object; effects: { chain?: unknown }[] };
const table = (abilities as { abilities: Record<string, Entry> }).abilities;
const hardy = (f: Fighter, level: number): Fighter => ({ ...f, level, hp: 900, maxHp: 900 });
const caster = (level: number): Fighter => ({ ...hardy(c.character('cleric', 'caster', 'fighters'), level),
  abilities: ['static_shock'] });
const cast = (level: number, foes: number) => {
  const b = new Battle({ id: 'storm', combatants: [caster(level),
    ...Array.from({ length: foes }, (_, i) => hardy(c.character('warrior', `g${i + 1}`, 'goblins'), 1))],
  abilities: Content.abilities }, 'storm', 200);
  for (let i = 0; i < 40 && b.state.actor !== 'caster'; i++) {
    b.step(b.legalCommands().find(x => x.ability === 'wait') ?? b.chosen());
  }
  const shock = b.legalCommands().find(x => x.ability === 'static_shock' && x.target === 'g2');
  return shock ? b.step(shock) : [];
};
const struck = (events: CombatEvent[]) => events.flatMap(e => e.type === 'damage' && e.damageType === 'electric' ? [e.target] : []);

describe('Conflict › The storm leaps', () => {
  it('four lightning spells are executable, each with its chain', () => {
    for (const id of ['static_shock', 'shock_pulse', 'bolt', 'electric_arc']) {
      expect(table[id]!.unsupported).toBeUndefined();
      expect(table[id]!.effects.some(e => e.chain)).toBe(true);
    }
  });
  it('a stormcaller knows Static Shock and an evoker Shock Pulse from the first', () => {
    expect(SpellSelection.plan(Traits.of('stormcaller')!).cantrips).toContain('static_shock');
    expect(SpellSelection.plan(Traits.of('evoker')!).cantrips).toContain('shock_pulse');
  });
  it('Static Shock strikes the one aimed at, then leaps one and a foe each two levels, never twice', () => {
    expect(struck(cast(1, 4))).toEqual(['g2', 'g1']);
    expect(struck(cast(4, 4))).toEqual(['g2', 'g1', 'g3', 'g4']);
    expect(struck(cast(8, 2))).toEqual(['g2', 'g1']);
  });
});

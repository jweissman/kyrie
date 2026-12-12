import { describe, expect, it } from 'bun:test';
import { Battle } from '../src/arena';
import { Content } from '../src/content';
import type { CombatEvent, Fighter } from '../src/model';
import { Amounts } from '../src/rules/amounts';
import { Creation } from '../src/rules/creation';

const content = new Content('polar-ray');
const ray = Content.abilities.find(a => a.id === 'polar_ray')!;
const hardy = (f: Fighter): Fighter => ({ ...f, hp: 500, maxHp: 500 });
const battle = (seed: string) => {
  const mage = { ...hardy(content.character('mage', 'mage', 'fighters')), level: 15, abilities: ['polar_ray'],
    maxSlots: Array(8).fill(0).concat(1), slots: Array(8).fill(0).concat(1),
    prepared: Array(8).fill([]).concat([['polar_ray']]), ready: Array(8).fill([]).concat([['polar_ray']]) };
  const b = new Battle({ id: 'polar', combatants: [mage,
    hardy(content.character('warrior', 'foe', 'goblins'))], abilities: Content.abilities }, seed, 200);
  while (b.state.actor !== 'mage' && !b.state.outcome) {
    b.step(b.legalCommands().find(x => x.ability === 'wait') ?? b.chosen());
  }
  return b;
};
const cold = (events: CombatEvent[]) => events.filter(e => e.type === 'damage' && e.damageType === 'cold');

describe('Polar Ray, by the SRD\'s numbers', () => {
  it('is an eighth-level evocation, 1d6 a casting level to twenty-five, with spell resistance and no save', () => {
    expect(ray.spell).toEqual({ tradition: 'arcane', level: 8, school: 'evocation', resistance: true });
    expect(Creation.spellbook('arcane', 8, 'evocation')).toContain('polar_ray');
    const effect = ray.effects[0]!, amount = effect.kind === 'damage' ? effect.amount : { kind: 'literal', value: 0 } as const;
    expect([1, 8, 20, 25, 30].map(castingLevel => Amounts.mean(amount, { castingLevel })))
      .toEqual([3.5, 28, 70, 87.5, 87.5]);
    expect(effect).toMatchObject({ kind: 'damage', damageType: 'cold', touch: 'ranged', target: 'enemy' });
    expect('save' in effect && effect.save).toBeFalsy();
  });

  it('harms only where its ranged touch lands and lays no freezing condition', () => {
    let hits = 0, misses = 0;
    for (const seed of 'abcdefghijklmnop'.split('')) {
      const b = battle(seed), events = b.step({ actor: 'mage', ability: 'polar_ray', target: 'foe' });
      const touch = events.find(e => e.type === 'attack' && e.touch);
      expect(touch).toMatchObject({ touch: 'ranged', target: 'foe' });
      const hit = touch?.type === 'attack' && touch.success;
      expect(cold(events).length).toBe(hit ? 1 : 0);
      expect(events.some(e => e.type === 'save')).toBe(false);
      expect(events.some(e => e.type === 'status' && e.detail === 'frozen')).toBe(false);
      if (hit) { hits++; } else { misses++; }
    }
    expect(hits).toBeGreaterThan(0);
    expect(misses).toBeGreaterThan(0);
  });
});

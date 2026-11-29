import { describe, expect, it } from 'bun:test';
import { Battle } from '../../../src/arena';
import { Content } from '../../../src/content';
import { Fighting } from '../../../src/rules/fighting';
import type { CombatEvent } from '../../../src/model';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Conflict › A bare hand's blow (OR-2660). The hole's
// straggler, a commoner with fists of 1d2 and Strength 15, had struck a level-one warrior in ring mail for 5, then 5,
// then 2, the first blow stunning her for her turns: Orsino's bludgeoning set off its stun on any blow that wounds,
// saved at 15. On a fragment of the rules, no world: a commoner's fists against a warrior over many seeded fights,
// each blow within the fist's 1d2 and the Strength behind it (a critical's addition apart), and none sets off a stun.
const fights = (n: number) => Array.from({ length: n }, (_, i) => {
  const warrior = new Content(`w${i}`).character('warrior', 'w', 'fighters', 'human');
  const commoner = new Content(`c${i}`).character('commoner', 'c', 'goblins', 'human');
  commoner.strength = 15;
  commoner.hp = commoner.maxHp = 40;
  const b = new Battle({ id: `fists${i}`, combatants: [warrior, commoner], abilities: Content.abilities }, `fists${i}`);
  for (let turn = 0; turn < 60 && !b.state.outcome; turn++) { b.step(b.chosen()); }
  return b.events;
});
const events: CombatEvent[] = fights(60).flat();
const blows = events.filter(e => e.type === 'damage' && e.actor === 'c' && e.target === 'w');

describe('Conflict › A bare hand\'s blow', () => {
  it('lands within the fist\'s 1d2 and the Strength behind it, and stuns no one by its kind', () => {
    const strength = Fighting.statMod(15);
    expect(blows.length).toBeGreaterThan(40);
    expect(events.some(e => e.type === 'attack' && e.actor === 'c' && e.weapon === 'fist')).toBe(true);
    for (const e of blows) {
      if (e.type !== 'damage') { continue; }
      const kept = e.rolled! - (e.modifiers?.critical ?? 0);
      expect(kept).toBeGreaterThanOrEqual(1 + strength);
      expect(kept).toBeLessThanOrEqual(2 + strength);
    }
    expect(events.filter(e => (e.type === 'save' && e.target === 'w' && e.kind === 'stun')
      || (e.type === 'status' && e.target === 'w' && e.detail === 'stun'))).toEqual([]);
  });
});

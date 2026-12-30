import { describe, expect, it } from 'bun:test';
import { FightBudget, type Cost } from '../../scripts/fight-budget';
import { QuantityBudget } from '../../scripts/quantity/budget';
import { QuantityEarnings } from '../../scripts/quantity/earnings';
import type { Readings } from '../../scripts/quantity/measures';
import type { CombatEvent } from '../../src/model';

// What a fight costs a first-level company, as the world gate reads it (OR-13662): of the reference country and each
// the page begins a life in, and all that the fight took, what was mended in it by a second wind among it, which is had
// once until a rest. The robbers' captain had read as costing nothing: 27 dealt, 14 of them mended.
const heal = (target: string, amount: number) => ({ type: 'heal', turn: 1, actor: target, target, amount, rolled: amount,
  hp: 9 }) as unknown as CombatEvent;
const cost = (world: string, calling: string, share: number, plain = share) =>
  ({ world, calling, depth: 'the first level', share, plain }) as Cost;
describe('what a fight costs a first-level company', () => {
  it('counts what the company mended in the fight, and nothing a foe did', () => {
    expect(FightBudget.mended([heal('wenna', 9), heal('captain', 13), heal('lambert', 5)], new Set(['wenna', 'lambert'])))
      .toBe(14);
  });
  it('is read over the reference country and every one the page begins a life in, by how far down', () => {
    expect(QuantityBudget.worlds).toEqual(['s0', ...QuantityEarnings.seeds]);
    expect(['mine 1', 'waterworks 2', 'woods'].map(d => QuantityBudget.depth(d)))
      .toEqual(['the first level', 'the second level', 'woods']);
    const budget = [cost('s0', 'warrior', 0.1), cost('s0', 'thief', 0.2), cost('talirawe', 'mage', 0.4)];
    const read = QuantityBudget.cost({ budget } as Readings);
    expect([read.value, read.note]).toEqual([20, 'warrior 10%, thief 20%, mage 40%, s0 20%, talirawe 40%']);
  });
  it('holds the Company\'s own hands for no band of the deep\'s', () => {
    expect(['region__s1_cohand', 'region__s1_veteran', FightBudget.hire].every(id => FightBudget.hands.has(id))).toBe(true);
  });
});

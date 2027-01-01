import { describe, expect, test } from 'bun:test';
import type { FightRecord, Stretch } from '../web/lookbook/fight-record';
import bats from '../web/lookbook/fight-bats.json';

// The fight that goes on by itself, as it is kept for its page of the lookbook (OR-14114; scripts/fight-goes-on.ts).
class Kept {
  static readonly record = bats as unknown as FightRecord;
  static stretches(on: Stretch = Kept.record.on): Stretch[] {
    return [on, ...on.asked?.answers.flatMap(a => Kept.stretches(a.on)) ?? []];
  }
  static ends(on: Stretch, who: string): boolean[] {
    if (on.asked) { return on.asked.answers.flatMap(a => Kept.ends(a.on, who)); }
    return [(on.blows.at(-1)!.combat.allies.find(f => f.id === who)?.hp ?? 0) > 0];
  }
}
describe('a fight that goes on by itself', () => {
  test('stops only where one could fall, with at most three answers that differ in how often they do', () => {
    const stops = Kept.stretches().flatMap(s => s.asked ?? []);
    expect(stops.length).toBeGreaterThan(0);
    for (const { said, answers } of stops) {
      expect(said).toContain('could fall');
      expect(answers.length).toBeGreaterThan(1);
      expect(answers.length).toBeLessThan(4);
      answers.slice(1).forEach((a, i) => { expect(a.falls - answers[i]!.falls).toBeGreaterThan(0.0999); });
      expect(answers.every(a => !/[>_]/.test(a.label))).toBe(true);
    }
  });
  test('by the same dice one of the company falls after some answers and stands after others', () => {
    const { on } = Kept.record, ends = Kept.ends(on, on.asked!.who);
    expect(new Set(ends).size).toBe(2);
  });
  test('tells each thing once and in its order, a turn at a time', () => {
    for (const s of Kept.stretches()) {
      const told = s.blows.flatMap(b => b.combat.exchanges.map(e => e.n!));
      expect(told).toEqual([...new Set(told)].toSorted((a, b) => a - b));
      expect(s.blows.every(b => b.combat.exchanges.length < 2)).toBe(true);
    }
  });
});

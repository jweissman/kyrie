import { describe, expect, it } from 'bun:test';
import { Duels } from '../../scripts/balance/duels';
import { VirtueKit, type Virtue } from '../../scripts/balance/virtue-kit';
import { VirtueRing } from '../../scripts/balance/virtue-ring';
import { Canon } from '../../src/canon/canon';
import { Content } from '../../src/content';
import { Effects } from '../../src/effects';
import type { CombatEvent } from '../../src/model';
import { ModifierSet, type LaidReduction } from '../../src/rules/modifiers';

// The laboratory of virtues (the owner, 26 December: asks/2026-12-26-virtue-tournament.md; DR-438; OR-11940): the same
// harm dealt five ways against five guards, by the game's own resolution, and who comes off the better read from it.
const table = VirtueRing.exchanges(), better = VirtueRing.better(table);
describe('the same harm dealt five ways, against five guards', () => {
  it('comes through each by what the blow and the guard are', () => {
    const { virtues } = VirtueKit;
    expect(virtues.map(a => virtues.map(g => table[a][g]))).toEqual([
      [16, 8, 21, 16, 0],
      [18, 24, 8, 18, 7],
      [8, 24, 15, 8, 12],
      [8, 16, 18, 8, 10],
      [24, 24, 8, 8, 24]]);
  });
  it('makes a ring of the first three, and of all five, each beating two and losing to two', () => {
    const three = new Map((['red', 'green', 'blue'] as const).map(a => [a, new Map([...better.get(a)!]
      .filter(([b]) => ['red', 'green', 'blue'].includes(b)))]));
    expect(Duels.loops(three, 3, 1)).toHaveLength(1);
    expect([VirtueRing.holds(three), VirtueRing.holds(better)]).toEqual([true, true]);
  });
});
describe('two alike but for their colour, fought to the end', () => {
  it('go as the exchanges do where there is strength enough to tell them apart, whoever acts first', () => {
    const pairs = VirtueRing.pairs({ hp: 144 }, 4);
    expect(pairs.map(p => [p.beats, p.loses, better.get(p.beats)!.get(p.loses), p.first, p.second]))
      .toEqual(pairs.map(p => [p.beats, p.loses, 1, 1, 1]));
    expect(VirtueRing.said(pairs)).toBe('holds');
  });
  it('are told even where the first to act wins, and the ring said not to hold', () => {
    const even = VirtueRing.pair('green', 'gold', { hp: 96 }, 4);
    expect([even.share, even.first, even.second]).toEqual([0.5, 1, 0]);
    expect(VirtueRing.said([even])).toBe('does not hold');
  });
});
describe('a reduction laid on its holder', () => {
  // Blows at one of a colour's guard, in turn: what came through each, and how many more the guard answers.
  const struck = (guard: Virtue, blows: [number, type?: string][]) => VirtueKit.within({}, () => {
    const who = VirtueKit.fighter('who', 'goblins', guard, { hp: 500 }), events: CombatEvent[] = [];
    return blows.map(([amount, type = 'slashing']) => {
      const was = who.hp;
      Effects.damage(who, { amount, type, triggers: false }, { source: { id: 'lab', kind: 'trap' }, fighters: [who], turn: 1,
        events, content: new Content('laid'), abilities: [], retreat: false, location: null });
      return [was - who.hp, who.statuses[0]?.amount ?? 0];
    });
  });
  it('that counts what it answers is spent by nothing else, and ends with the last', () => {
    expect(struck('red', [[10], [10, 'fire'], [3], [10]])).toEqual([[2, 1], [10, 1], [0, 0], [10, 0]]);
    expect(struck('gold', [[10], [10, 'fire'], [10, 'fire']])).toEqual([[2, 1], [2, 0], [10, 0]]);
  });
  it('that leaves a least is a cap, or never takes the whole of a blow', () => {
    expect(struck('green', [[24], [8], [3]]).map(([n]) => n)).toEqual([8, 8, 3]);
    expect(struck('blue', [[24], [3], [1]]).map(([n]) => n)).toEqual([21, 1, 1]);
  });
  it('is refused where it leaves, answers or is spent by nothing known', () => {
    const vocabulary = { saveKinds: [], damageTypes: ['physical', 'fire'] };
    const said = (reduces: object) => () => {
      ModifierSet.validate({ reduces: reduces as LaidReduction }, 'laid', vocabulary);
    };
    expect(said({ amount: 8, least: 1, to: ['all', 'fire'], spentBy: 'harm' })).not.toThrow();
    for (const wrong of [{ least: -1 }, { to: ['cheese'] }, { spentBy: 'turn' }]) {
      expect(said({ amount: 8, ...wrong })).toThrow(/a reduction leaves/);
    }
  });
});
describe('the laboratory\'s own things', () => {
  it('are in no catalog and in no fight but its own', () => {
    const own = VirtueKit.within({}, () => Object.keys(Content.statuses).filter(id => id.startsWith('lab_')));
    expect(own).toHaveLength(9);
    expect(own.filter(id => Canon.conditions[id] ?? Content.statuses[id])).toEqual([]);
    expect(Content.ability('red_bare')).toBeUndefined();
    expect(() => Effects.status('lab_cap')).toThrow(/Unknown status/);
  });
});

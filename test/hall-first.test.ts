import { describe, expect, test } from 'bun:test';
import { HallCast } from '../src/survival/hall-cast';
import { HallClock } from '../src/survival/hall-clock';
import { HallFight } from '../src/survival/hall-fight';
import type { Body, Ground, Place, Receipt, SpellId } from '../src/survival/hall-types';

// What goes off as one goes (DR-758, OR-14433): each spell there is as good as it is in its own place, and is another
// thing than there; and its words are true of it.
const open: Ground = { stood: at => at, clear: () => true };
let many = 0;
const straw = (at: Place): Body => {
  const foe = HallCast.foe(many++, at);
  return { ...foe, pace: 0, to: 'stays', fighter: { ...foe.fighter, hp: 9000, maxHp: 9000 } };
};
const played = (spell: SpellId, slot: 'primary' | 'area', those: readonly Place[],
  { level = 5, seconds = 3, goes = 0 }: { level?: number; seconds?: number; goes?: number } = {}): Receipt[] => {
  const you = HallCast.you([0, 0]), fight = new HallFight('first', open, you, { foes: those.map(straw), slots: [] });
  Object.assign(you.fighter, { hp: 9000, maxHp: 9000 });
  fight.level = level;
  fight.slots.holds([spell], {}, { [spell]: slot });
  const { ticks } = HallClock;
  return Array.from({ length: seconds * ticks }, (_, n) => fight.on([goes * (n + 1) / ticks, 0])).flat();
};
const of = <K extends Receipt['kind']>(all: readonly Receipt[], kind: K): Extract<Receipt, { kind: K }>[] =>
  all.filter((r): r is Extract<Receipt, { kind: K }> => r.kind === kind);
const ring = (far: number, of_ = 8): Place[] => Array.from({ length: of_ }, (_, n) =>
  [far * Math.cos(n * 2 * Math.PI / of_), far * Math.sin(n * 2 * Math.PI / of_)]);

describe('a spell that goes off as one goes', () => {
  test('thin rays go out at once, one for each of the nearest, and there are more of them as one rises', () => {
    const first = (slot: 'primary' | 'area', level: number): number => {
      const all = of(played('ray_of_frost', slot, ring(4), { level }), 'casts'), begun = all.filter(c => c.tick === all[0]!.tick);
      expect(new Set(begun.map(c => c.to)).size).toBe(begun.length);
      return begun.length;
    };
    expect([1, 5, 12].map(l => first('primary', l))).toEqual([1, 2, 5]);
    expect(first('area', 12)).toBe(1);
  });
  test('lightning waits for no file, and leaps from the nearest to whoever is next to them, again and again', () => {
    const near: Place[] = [[3, 0], [3, 3], [0, 4], [-3, 4], [-6, 4]], all = played('lightning_bolt', 'primary', near), lines = of(all, 'casts');
    expect(lines[0]!.line).toEqual([[0, 0], ...near.slice(0, 4)]);
    expect(lines.length).toBeGreaterThan(5);
    expect(of(played('lightning_bolt', 'primary', [[9, 0]]), 'casts')).toEqual([]);
    expect(of(played('lightning_bolt', 'area', [[3, 0]]), 'casts')).toEqual([]);
  });
  test('small balls go one after another at whoever is nearest, and burst on nobody but those beside them', () => {
    const those: Place[] = [[3, 0], [4, 0.5], [6.5, 0]], all = played('fireball', 'primary', those);
    const small = of(all, 'bursts'), great = of(played('fireball', 'area', [[7, 0], [7.5, 0.5], [7, 1], [8, 0]]), 'bursts');
    expect(small.length).toBeGreaterThan(2);
    expect([small[0]!.at, small.every(b => b.far < great[0]!.far / 2)]).toEqual([[3, 0], true]);
    expect(new Set(of(all, 'touches').filter(t => t.tick === small[0]!.tick).map(t => t.who)).size).toBe(2);
  });
  test('flames are held on whoever is close, whichever way one goes', () => {
    const behind: Place[] = [[-1.5, 0]], how = { goes: 0.6, seconds: 1.5 };
    expect(of(played('burning_hands', 'primary', behind, how), 'touches').length).toBeGreaterThan(1);
    expect(of(played('burning_hands', 'area', behind, how), 'touches')).toEqual([]);
  });
});

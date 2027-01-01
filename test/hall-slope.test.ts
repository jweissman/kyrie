import { describe, expect, test } from 'bun:test';
import { HallCast } from '../src/survival/hall-cast';
import { HallClock } from '../src/survival/hall-clock';
import { HallFight } from '../src/survival/hall-fight';
import { HallGoing } from '../src/survival/hall-going';
import { HallSpace } from '../src/survival/hall-space';
import { HallTide } from '../src/survival/hall-tide';
import type { Body, FoeKind, Ground, Place, Receipt } from '../src/survival/hall-types';

// How a run rises from its kind first minute (DR-729, OR-14346): foes look ahead, cut off, and quicken.
const open: Ground = { stood: at => at, clear: () => true };
const pace = HallCast.mage.pace / HallClock.ticks;
const round = (tick: number, out = 5): Place => [Math.cos(tick * pace / out) * out, Math.sin(tick * pace / out) * out];
const foe = (kind: FoeKind, n: number, at: Place): Body => HallCast.comes(kind, n, at);
// Somebody who goes about so, from a second of the run on.
const played = (foes: Body[], from: number, way: (tick: number) => Place, seconds: number): { fight: HallFight;
  all: Receipt[] } => {
  const fight = new HallFight('one', open, HallCast.you(way(0)), { foes, slots: [] });
  fight.tick = from * HallClock.ticks;
  return { fight, all: Array.from({ length: seconds * HallClock.ticks }, (_, i) => fight.on(way(i))).flat() };
};

describe('the slope of a run', () => {
  test('it is seen where whoever runs will be, straight on or round; and in the first minute nobody looks', () => {
    for (const [way, off] of [[round, 0.3], [(t: number): Place => [t * pace, 0], 0.01]] as const) {
      const going = new HallGoing();
      for (let i = 0; i < 60; i++) { going.on(way(i), 4500 + i); }
      for (const later of [0.25, 0.6]) {
        expect(HallSpace.far(going.soon(later), way(59 + later * HallClock.ticks))).toBeLessThan(off);
      }
      going.on(way(60), 59 * HallClock.ticks);
      expect(going.soon(1)).toEqual([...way(60)]);
    }
  });
  test('a club comes down where one who runs round comes to, and not where one is who has turned', () => {
    const stands = (): Body[] => [{ ...foe('ogre', 1, [0, 3.4]), pace: 0 }];
    const near = (way: (tick: number) => Place, from: number): number[] => {
      const { all } = played(stands(), from, way, 3);
      return all.filter(r => r.kind === 'smites').map(r => r.kind === 'smites'
        ? HallSpace.far(r.at, way(r.tick - from * HallClock.ticks - 1)) : 9);
    };
    const wide = 1.25 + HallCast.mage.round / 2;
    expect(near(round, 150)[0]).toBeLessThan(wide);
    expect(near(round, 0)[0] ?? 9).toBeGreaterThan(wide);
    const raised = played(stands(), 150, round, 3).all.find(r => r.kind === 'raises')!.tick - 4500;
    const turns = (tick: number): Place => round(tick < raised + 2 ? tick : 2 * (raised + 2) - tick);
    expect(near(turns, 150)[0]).toBeGreaterThan(wide);
  });
  test('wolves come each from a side of its own, and some rats go to where whoever runs will be', () => {
    const on = (tick: number): Place => [tick * pace, 0], rats = [1, 2, 3].map(n => foe('rat', n, [10, 8]));
    played(rats, 150, on, 0.5);
    expect(rats.map(r => !!r.heads)).toEqual([false, false, true]);
    expect(rats[2]!.heads![0]).toBeGreaterThan(on(15)[0] + 3);
    const wolves = [1, 2, 3].map(n => foe('wolf', n, [12, 9]));
    played(wolves, 150, on, 0.5);
    expect(new Set(wolves.map(w => w.heads!.join())).size).toBe(3);
    const first = [3].map(n => foe('rat', n, [10, 8]));
    played(first, 20, on, 0.5);
    expect(first[0]!.heads).toBeUndefined();
  });
  test('all quicken together as the run goes on, and after the first minute a few rats more than the rest', () => {
    const tide = new HallTide({ of: () => 0.5 } as never, open, { start: [0, 0], doors: [[0, 0]] });
    const foes = [1, 5].map(n => foe('rat', n, [0, 0])), { rat: { pace: own } } = HallCast;
    const at = (seconds: number): number[] => {
      tide.hastens(seconds * HallClock.ticks, foes);
      return foes.map(f => f.pace / own);
    };
    expect(at(0)).toEqual([1, 1]);
    expect(at(60)[0]).toBeCloseTo(1.18, 5);
    const [most, few] = at(240) as [number, number], mage = HallCast.pace(16, HallCast.you([0, 0]).fighter);
    expect(few / most).toBeCloseTo(1.15, 5);
    expect([most * own / mage > 0.95, few * own > mage]).toEqual([true, true]);
  });
});

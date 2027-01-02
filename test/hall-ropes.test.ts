import { expect, test } from 'bun:test';
import type { Point } from 'kyr-cartographer';
import { HallRopes } from '../web/arenas/hall/hall-ropes';
import type { Rat } from '../web/arenas/hall/hall-rats';

// The rope as it is seen (OR-14435): each that it throws has a rope of its own, and all whom it goes round have one.
const ats: readonly Point[] = [[4, 0], [4.6, 0.9], [5, -0.7], [5.6, 0.2]];
const rats = new Map(ats.map((at, n) => [n + 1, { at, was: at, since: 1000, kind: 'goblin' } as unknown as Rat]));
const shown = (goes: 'heaves' | 'lassoes', still: boolean): ReturnType<HallRopes['shown']> => {
  const ropes = new HallRopes();
  for (const n of rats.keys()) { ropes.told({ kind: 'binds', who: `goblin-${n}`, lasts: 1, goes } as never); }
  ropes.on(400);
  return ropes.shown(rats, [0, 0], still);
};
// How many of its parts begin at the hand.
const hands = ({ among }: ReturnType<typeof shown>): number =>
  among.filter(p => p.line?.some(({ at: [x, y] }) => Math.hypot(x, y) < 0.05)).length;
test('one that goes round many is a single rope from the hand, and lies outside of all of them', () => {
  for (const still of [false, true]) {
    expect([hands(shown('heaves', still)), hands(shown('lassoes', still))]).toEqual([ats.length, 1]);
    const mid: Point = [4.8, 0.1], round = shown('lassoes', still).among.filter(p => p.turned?.[2] === -1)
      .flatMap(p => p.line!.map(l => l.at));
    const least = Math.min(...round.map(([x, y]) => Math.hypot(x - mid[0], y - mid[1])));
    expect(least).toBeGreaterThan(Math.max(...ats.map(([x, y]) => Math.hypot(x - mid[0], y - mid[1]))));
  }
});

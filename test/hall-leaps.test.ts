import { expect, test } from 'bun:test';
import { Runs } from 'kyr-cartographer';
import { HallCast } from '../src/survival/hall-cast';
import { HallClock } from '../src/survival/hall-clock';
import { HallLeaps } from '../src/survival/hall-leaps';
import { HallSpace } from '../src/survival/hall-space';
import type { Nerves } from '../src/survival/hall-standing';
import type { Body, FoeKind, Happening, Place } from '../src/survival/hall-types';
import { HallRoom } from '../web/arenas/hall/hall-room';

// A wing with one way into it is no safe place (OR-14366): who has waited there behind the others climbs, and comes
// down inside it.
const [wide, tall, fine] = [60, 40, 4], grid = new Uint8Array(wide * tall * fine * fine);
const wall = (x: number, y: number, w: number, h: number): void => {
  for (let j = y * fine; j < (y + h) * fine; j++) { grid.fill(1, (j * wide + x) * fine, (j * wide + x + w) * fine); }
};
// A room of ten squares by ten with a door of one, in a hall.
wall(9, 9, 12, 1);
wall(9, 20, 12, 1);
wall(9, 9, 1, 12);
wall(20, 9, 1, 5);
wall(20, 15, 1, 6);
const ground = HallRoom.ground({ wide, tall, fine, step: Runs.of(grid), start: [15, 15], doors: [] });
type Leapt = Extract<Happening, { kind: 'descends' }>;
const leapt = (at: Place, { kind = 'rat' as FoeKind, many = 12, seconds = 6 } = {}): { all: Leapt[]; foes: Body[] } => {
  const all: Leapt[] = [], player = HallCast.you(at);
  const foes = Array.from({ length: many }, (_, n) => HallCast.comes(kind, n, [26 + n % 4, 24 + n / 4]));
  const nerves = { ground, player, strikes: () => false, sees: () => [14, 10], soon: () => at,
    say: (r: Happening) => { if (r.kind === 'descends') { all.push(r); } } };
  const leaps = new HallLeaps(nerves as unknown as Nerves);
  for (let tick = 1; tick <= seconds * HallClock.ticks; tick++) { leaps.on(foes, tick); }
  return { all, foes };
};
test('some of many who have waited come down inside, by a wall, in the sight of whoever plays and not upon them', () => {
  const at: Place = [15, 15], { all } = leapt(at);
  expect(all.length).toBeGreaterThan(3);
  for (const { at: to, from, lasts } of all) {
    expect([ground.clear(at, to), HallSpace.far(at, from) > HallSpace.far(at, to), HallSpace.far(at, to) >= 3,
      lasts > 0.5]).toEqual([true, true, true, true]);
  }
  expect(leapt(at, { seconds: 2.5 }).all).toEqual([]);
});
test('a few who wait do not, nor the slow dead; and nobody does where they can come straight on', () => {
  const at: Place = [15, 15];
  expect([leapt(at, { many: 7 }).all, leapt(at, { kind: 'ogre' }).all, leapt([27, 30]).all]).toEqual([[], [], []]);
});
test('who has come down crouches there for a moment before it comes on', () => {
  const { all, foes } = leapt([15, 15], { seconds: 3.2 }), down = foes.filter(f => f.to === 'stays');
  expect([all.length > 0, down.length]).toEqual([true, all.length]);
});

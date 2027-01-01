import { describe, expect, it } from 'bun:test';
import { Ground, LooseThings, PlanStops, Reach, type PlanLeaving, type Point } from 'kyr-cartographer';
import { ArenaBook } from '../scripts/arenas/arena-book';
import { SeenBelow } from '../scripts/arenas/seen-below';
import { ArenaSheets } from '../src/topology/arenas/arena-sheets';
import { Arenas } from '../src/topology/arenas/arenas';
import { GatehouseFloors } from '../src/topology/arenas/gatehouse-floors';
import type { Laid, Spawn } from '../src/topology/arenas/arena-types';

// Whoever steps on to a stair walks on down it and is at the same spot of the floor under it (DR-703): so a stair that
// goes from one place to another is in both where it is in either, each told from the corner it is told from.
interface End { laid: Laid; stair: PlanLeaving; spawn: Spawn }
const end = (kind: string, key: string, way: string): End => {
  const laid = ArenaBook.all.laid(kind, key);
  return { laid, stair: laid.plan.leaving.find(l => l.id === way)!, spawn: laid.spawns.find(s => s.id === way)! };
};
const framed = ({ laid: { from: [left, top] = [0, 0] } }: End, [x, y]: Point): Point => [x - left, y - top];
// The side that whoever goes down by it is going.
const down = ({ goes, side }: PlanLeaving): number => goes === 'up' ? Ground.back(side) : side;
// How far off the end that one steps off at somebody stands who has come by it, in its own line; and how far aside.
const clear = ({ stair: { goes, at: [x, y, w, h], ...stair }, spawn: { at } }: End): Point => {
  const to = goes === 'up' ? down({ goes, at: [x, y, w, h], ...stair }) : (stair.side + 2) % 4;
  const [dx, dy] = [at[0] - x - w / 2, at[1] - y - h / 2], [i, j] = [Ground.dx[to]!, Ground.dy[to]!];
  return [dx * i + dy * j - (to % 2 ? h : w) / 2, Math.abs(dx * j + dy * i)];
};
// Whether a body of one square goes on from there to where it is at home.
const goes = ({ laid: { plan, start }, spawn }: End): boolean => {
  const reach = new Reach(PlanStops.of(LooseThings.apart(plan).floor), 1);
  return reach.from(start)[reach.point(spawn.at)]! >= 0;
};
describe('a stair from one place to another', () => {
  for (const key of ['one', 'two', 'three']) {
    it(`lies on the same squares of both and goes the same way, with a clear pace at either end: ${key}`, () => {
      const kinds = [...Arenas.kinds, 'the-undercroft', 'under-the-hall', 'under-the-hall-2', 'under-the-hall-3', 'over-the-gate',
        ...GatehouseFloors.kinds];
      const stairs = kinds.flatMap(kind => {
        const laid = ArenaBook.all.laid(kind, key);
        return laid.plan.leaving.filter(l => l.by === 'stair' && l.goes === 'down')
          .map(stair => ({ laid, stair, spawn: laid.spawns.find(s => s.id === stair.id)! }));
      });
      expect(stairs.length).toBeGreaterThan(3);
      for (const upper of stairs) {
        const { arena, way } = upper.spawn.to!, lower = end(arena, key, way), name = `${upper.laid.kind} ${arena}`;
        const [a, b] = [upper, lower].map(e => {
          const [x, y, w, h] = e.stair.at;
          return [...framed(e, [x, y]), w, h, down(e.stair)];
        });
        expect([name, b]).toEqual([name, a]);
        for (const e of [upper, lower]) {
          const [off, aside] = clear(e);
          expect([name, off >= 1 && off <= 1.5, aside < 1e-9, goes(e)]).toEqual([name, true, true, true]);
        }
        expect([name, lower.spawn.to]).toEqual([name, { arena: upper.laid.kind, way: upper.stair.id }]);
      }
    }, 20000);
  }
  it('is gone on to at its head alone, its other sides having a kerb that a bolt goes over', () => {
    const { laid: { plan }, stair: { at: [x, y, w, h], side }, spawn } = end('hall-of-the-tree', 'one', 'stair');
    const { step, bolt, fine, wide } = PlanStops.of(plan), [cx, cy] = [x + w / 2, y + h / 2];
    const past = [0, 1, 2, 3].map(i => {
      const [px, py] = [cx + Ground.dx[i]! * (w / 2 + 0.1), cy + Ground.dy[i]! * (h / 2 + 0.1)];
      const s = Math.floor(py * fine) * wide + Math.floor(px * fine);
      return [step[s], bolt[s]];
    });
    expect(spawn.facing).toBe(Ground.back(side));
    expect(past).toEqual([0, 1, 2, 3].map(i => i === spawn.facing ? [0, 0] : [1, 0]));
  });
  it('has the floor at its foot seen from its head, as large as it is and of less contrast', () => {
    const { plan } = ArenaBook.all.laid('under-the-hall', 'one'), own = ArenaSheets.painted(plan, 4);
    const seen = SeenBelow.picture(plan, 4);
    expect([seen.wide, seen.tall, seen.box]).toEqual([own.wide, own.tall, own.box]);
    const spread = (rgba: Uint8ClampedArray): number => {
      const greens = [...rgba].filter((_, i) => i % 4 === 1 && rgba[i + 2] === 255).sort((a, b) => a - b);
      return greens[Math.floor(greens.length * 0.95)]! - greens[Math.floor(greens.length * 0.05)]!;
    };
    expect(spread(seen.rgba) / spread(own.rgba)).toBeWithin(0.3, 0.75);
  });
});

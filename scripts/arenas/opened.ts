import { mkdirSync } from 'node:fs';
import { Fires, LooseThings, type Box, type Fire, type FloorPlan, type PlanLeaving, type Point } from 'kyr-cartographer';
import { ArenaSheets } from '../../src/topology/arenas/arena-sheets';
import type { Spawn } from '../../src/topology/arenas/arena-types';
import { Errands } from '../../src/world/errands';
import { Mosaic } from './mosaic';
import { Pictures } from './pictures';
import { TilePart } from './tile-part';

// A gate as it is to whoever carries what opens it (key), or a room with its lamp lit by what is given there (fire):
// one picture, and where that lies, in squares.
export interface Open { key: string; piece: { box: Box; path: string; units: readonly number[] }; fire?: Fire }

// The gates of a floor that are down to all but those who carry a thing, painted as they stand open, to be laid over
// the tiles that have them shut (<kind>/open-<way>/<points to a square>.webp); and the rooms with a lamp that can be
// lit, as each is when it is (<kind>/lit-<room>/...).
export class Opened {
  static async write(plan: FloorPlan, { kind, spawns }: { kind: string; spawns: readonly Spawn[] },
    to: string): Promise<Open[]> {
    const out: Open[] = [], { floor } = LooseThings.apart(plan);
    for (const { id, key } of spawns) {
      if (!key) { continue; }
      const path = `/open-${id}`, leaving = floor.leaving.map(l => l.id === id ? this.unbarred(l) : l);
      const box = this.about(floor.leaving.find(l => l.id === id)!.mouth!.flat());
      await this.painted({ ...floor, leaving }, box, `${to}${path}`);
      out.push({ key, piece: { box, path, units: TilePart.how.units } });
    }
    return [...out, ...await this.lamps(floor, kind, to)];
  }
  // What may be lit, as it is when it is; and, of one that lights no more than what is about it, how far that is.
  private static readonly lights = [['oillamp', 'litlamp', Infinity], ['coldoven', 'breadoven', 3]] as const;
  // How far beyond its room a lamp is seen to light the walls.
  private static readonly walls = [3, 4, 3, 2] as const;
  private static async lamps(floor: FloorPlan, kind: string, to: string): Promise<Open[]> {
    const out: Open[] = [];
    for (const { id, at } of floor.rooms) {
      for (const [dark, lights, far] of this.lights) {
        const errand = Errands.of(kind, dark, id);
        const thing = floor.fixtures.find(f => f.kind === dark && f.room === id);
        if (!errand || !thing) { continue; }
        const fixtures = floor.fixtures.map(f => f === thing ? { ...f, kind: lights } : f);
        const lit: FloorPlan = { ...floor, fixtures };
        const path = `/lit-${id}`, box = this.lighted(at, thing.at, far);
        await this.painted(lit, box, `${to}${path}`);
        const fire = Fires.of(lit).find(f => f.kind === lights);
        out.push({ key: errand.id, piece: { box, path, units: TilePart.how.units }, ...fire && { fire } });
      }
    }
    return out;
  }
  // So much of a room, in whole squares, as is otherwise when a thing in it is lit.
  private static lighted([x, y, w, h]: Box, [a, b, c, d]: Box, far: number): Box {
    const [west, north, east, south] = this.walls, { floor, ceil, max, min } = Math;
    const [left, top] = [max(x - west, floor(a - far)), max(y - north, floor(b - far))];
    return [left, top, min(x + w + east, ceil(a + c + far)) - left, min(y + h + south, ceil(b + d + far)) - top];
  }
  // As any way is that is gone by: into the dark, with nothing across it.
  private static unbarred({ id, room, goes, by, at, side, mouth }: PlanLeaving): PlanLeaving {
    return { id, room, goes, by, at, side, ...mouth && { mouth }, dark: true };
  }
  // The whole squares that it goes through the wall by, and the one before them, where its shadow lay.
  private static about(mouth: readonly Point[]): Box {
    const [left, top, right, foot] = mouth.reduce<[number, number, number, number]>(([l, t, r, f], [x, y]) =>
      [Math.min(l, Math.floor(x)), Math.min(t, Math.floor(y)), Math.max(r, Math.ceil(x)), Math.max(f, Math.ceil(y))],
    [Infinity, Infinity, -Infinity, -Infinity]);
    return [left, top - 1, right - left, foot - top + 1];
  }
  private static async painted(plan: FloorPlan, box: Box, to: string): Promise<void> {
    mkdirSync(to, { recursive: true });
    const { wide, tall, rgba } = ArenaSheets.relief(plan, TilePart.most, { part: box, cold: true }).picture();
    let part = new Mosaic(wide, tall, rgba);
    for (const unit of [...TilePart.how.units].reverse()) {
      await Pictures.write({ ...part, box }, `${to}/${unit}.webp`, 84);
      part = part.half();
    }
  }
}

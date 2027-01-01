import { mkdirSync } from 'node:fs';
import { LooseThings, type Box, type FloorPlan, type PlanLeaving, type Point } from 'kyr-cartographer';
import { ArenaSheets } from '../../src/topology/arenas/arena-sheets';
import type { Spawn } from '../../src/topology/arenas/arena-types';
import { Mosaic } from './mosaic';
import { Pictures } from './pictures';
import { TilePart } from './tile-part';

// A gate as it is to whoever carries what opens it (key): one picture, and where that lies, in squares.
export interface Open { way: string; key: string; piece: { box: Box; path: string; units: readonly number[] } }

// The gates of a floor that are down to all but those who carry a thing, painted as they stand open, to be laid over
// the tiles that have them shut (<kind>/open-<way>/<points to a square>.webp).
export class Opened {
  static async write(plan: FloorPlan, spawns: readonly Spawn[], to: string): Promise<Open[]> {
    const out: Open[] = [], { floor } = LooseThings.apart(plan);
    for (const { id, key } of spawns) {
      if (!key) { continue; }
      const path = `/open-${id}`, leaving = floor.leaving.map(l => l.id === id ? this.unbarred(l) : l);
      const box = this.about(floor.leaving.find(l => l.id === id)!.mouth!.flat());
      await this.painted({ ...floor, leaving }, box, `${to}${path}`);
      out.push({ way: id, key, piece: { box, path, units: TilePart.how.units } });
    }
    return out;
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

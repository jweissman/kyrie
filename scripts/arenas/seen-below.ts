import { PointedAt, Pointing, type Box, type FloorPlan, type Picture, type Point } from 'kyr-cartographer';
import { ArenaSheets } from '../../src/topology/arenas/arena-sheets';
import type { ArenaSheet, Laid, Spawn } from '../../src/topology/arenas/arena-types';
import { ArenaBook } from './arena-book';
import type { Mosaic } from './mosaic';
import { Pictures } from './pictures';

// arena: which it is. path: where its picture is, in the folder of the arena over it, and box: how that lies there, in
// squares. rooms: its rooms and the ways between, by name, as they lie there too; foot: which the stair comes down in.
export interface Flat { arena: string; path: string; box: Box; foot: string;
  rooms: readonly { name: string; line: readonly Point[] }[] }
// The floor over it: where it is told from, its ways, and its stairs.
type Over = Pick<ArenaSheet, 'key' | 'from' | 'spawns'> & { plan: Pick<FloorPlan, 'leaving'> };

// A floor as it is seen from the one over it (DR-703), down a stair and past the edge: one still picture, with nobody
// in it, of less contrast than the floor that is stood on and of hardly any colour but the dark's.
export class SeenBelow {
  // How strongly a floor that is under another is seen from it: 0 is not at all. This one number is the whole of it.
  static readonly strength = 0.78;
  private static readonly unit = 12;
  // What its tones are drawn in toward, by how much; how much of its colour goes; and the tint of what is left.
  private static readonly grey = { at: 70, much: 0.6, lost: 0.45, tint: [0.92, 0.97, 1.1] } as const;
  // What is at the foot of a stair of it, and the way that it is come into by there; nothing where no stair goes down.
  static under({ key, spawns, plan: { leaving } }: Over): { laid: Laid; way: Spawn } | undefined {
    const stair = leaving.find(l => l.by === 'stair' && l.goes === 'down');
    const to = spawns.find(s => s.id === stair?.id)?.to, laid = to && ArenaBook.all.laid(to.arena, key);
    const way = laid?.spawns.find(s => s.id === to?.way);
    return laid && way && { laid, way };
  }
  // top: the floor over it as it is painted at the smallest size, and where its corner is: past that it is seen whole,
  // and under it only as far as that is bare.
  static async write(over: Over, top: { mosaic: Mosaic; box: Box }, to: string): Promise<Flat | undefined> {
    const under = this.under(over);
    if (!under) { return undefined; }
    const { laid: { plan, kind, from = [0, 0] }, way } = under, path = '/below.webp', { unit } = this;
    const [dx, dy] = [0, 1].map(i => (over.from?.[i] ?? 0) - from[i]!) as [number, number];
    const picture = this.picture(plan, unit), [left, top0, wide, tall] = picture.box;
    const box = [left + dx, top0 + dy, wide, tall] as const;
    this.bared(picture, top.mosaic, [(box[0] - top.box[0]) * unit, (box[1] - top.box[1]) * unit]);
    await Pictures.clear(picture, `${to}${path}`, 80);
    const own = PointedAt.all(plan).filter(p => p.what === 'room' || p.what === 'way');
    const foot = Pointing.at(own.filter(p => p.what === 'room'), way.at)!.name;
    return { arena: kind, path, box, foot, rooms: own.map(({ name, outline }) =>
      ({ name, line: outline.map(([x, y]): Point => [x + dx, y + dy]) })) };
  }
  // So much of it taken away at each point as what is over it hides, and the rest left as strong as it is shown.
  static bared({ wide, tall, rgba }: Picture, over: Pick<Mosaic, 'wide' | 'tall' | 'rgba'>, [x, y]: readonly [number, number]): void {
    for (let j = 0; j < tall; j++) {
      for (let i = 0; i < wide; i++) {
        const [across, down] = [x + i, y + j];
        const on = across >= 0 && down >= 0 && across < over.wide && down < over.tall;
        const hides = on ? over.rgba[(down * over.wide + across) * 4 + 3]! / 255 : 0;
        rgba[(j * wide + i) * 4 + 3]! *= this.strength * (1 - hides);
      }
    }
  }
  static picture(plan: FloorPlan, unit: number, part?: Picture['box']): Picture {
    const whole = ArenaSheets.painted(plan, unit, part), rgba = new Uint8ClampedArray(whole.rgba);
    const { at, much, lost, tint } = this.grey;
    for (let i = 0; i < rgba.length; i += 4) {
      const grey = rgba[i]! * 0.3 + rgba[i + 1]! * 0.55 + rgba[i + 2]! * 0.15;
      for (const [k, by] of tint.entries()) {
        rgba[i + k] = (at + (rgba[i + k]! * (1 - lost) + grey * lost - at) * much) * by;
      }
    }
    return { ...whole, rgba };
  }
}

import { Overhead, PlanRelief, PointedAt, Pointing, Vista, type Box, type FloorPlan, type Picture,
  type Point } from 'kyr-cartographer';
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
  // How far past the floor over it a great one is drawn, in squares across and down: as far as is seen from its edge.
  private static readonly past = [26, 18] as const;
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
    const picture = this.picture(plan, unit, this.part(PlanRelief.box(plan), top.box, [dx, dy]));
    const [left, top0, wide, tall] = picture.box;
    const box = [left + dx, top0 + dy, wide, tall] as const;
    this.bared(picture, top.mosaic, [(box[0] - top.box[0]) * unit, (box[1] - top.box[1]) * unit]);
    await Pictures.clear(picture, `${to}${path}`, 80);
    const own = PointedAt.all(plan).filter(p => p.what === 'room' || p.what === 'way');
    const foot = Pointing.at(own.filter(p => p.what === 'room'), way.at)!.name;
    // What is seen from a gate of it is known from the first, and is no room.
    const far = (plan.shapes?.views ?? []).map(({ at: [x, y] }) => ({ name: foot, outline: this.about([x, y]) }));
    return { arena: kind, path, box, foot, rooms: [...own, ...far].map(({ name, outline }) =>
      ({ name, line: outline.map(([x, y]): Point => [x + dx, y + dy]) })).filter(r => this.reaches(r.line, box)) };
  }
  // Whether any of a room is in the picture.
  private static reaches(line: readonly Point[], [x, y, w, h]: Box): boolean {
    const [across, down] = [0, 1].map(i => line.map(p => p[i]!)) as [number[], number[]];
    return Math.max(...across) > x && Math.min(...across) < x + w && Math.max(...down) > y && Math.min(...down) < y + h;
  }
  private static about([x, y]: Point): Point[] {
    const { deep } = Vista;
    return [[x - 4, y], [x + 4, y], [x + deep, y + deep], [x - deep, y + deep]];
  }
  // So much of it as can be seen from the one over it, in whole squares of its own.
  private static part([l, t, w, h]: Box, [x, y, across, down]: Box, [dx, dy]: readonly [number, number]): Box {
    const [a, b] = this.past, [left, top] = [Math.max(l, x - dx - a), Math.max(t, y - dy - b)];
    return [left, top, Math.min(l + w, x - dx + across + a) - left, Math.min(t + h, y - dy + down + b) - top];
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
  // Its arches are laid over it, but for a walk, which is the floor that it is seen from.
  private static arched(plan: FloorPlan, unit: number, { box: [l, t], wide, tall, rgba }: Picture): void {
    const walks = (plan.shapes?.spans ?? []).flatMap(s => s.parapet ? [[s.from, s.to]] : []);
    for (const { of, piece } of Overhead.of(plan)) {
      if (!piece || walks.some(ends => ends.every(at => this.within(piece, at)))) { continue; }
      const arch = Overhead.piece(plan, of, unit), [x, y] = [(piece[0] - l) * unit, (piece[1] - t) * unit];
      for (let j = Math.max(0, -y); j < Math.min(arch.tall, tall - y); j++) {
        for (let i = Math.max(0, -x); i < Math.min(arch.wide, wide - x); i++) {
          const [from, to] = [(j * arch.wide + i) * 4, ((y + j) * wide + x + i) * 4], much = arch.rgba[from + 3]! / 255;
          for (let k = 0; k < 3; k++) { rgba[to + k] = rgba[to + k]! * (1 - much) + arch.rgba[from + k]! * much; }
          rgba[to + 3] = Math.max(rgba[to + 3]!, arch.rgba[from + 3]!);
        }
      }
    }
  }
  private static within([x, y, w, h]: Box, [a, b]: Point): boolean {
    return a >= x && a <= x + w && b >= y && b <= y + h;
  }
  static picture(plan: FloorPlan, unit: number, part?: Picture['box']): Picture {
    const whole = ArenaSheets.painted(plan, unit, part), rgba = new Uint8ClampedArray(whole.rgba);
    this.arched(plan, unit, { ...whole, rgba });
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

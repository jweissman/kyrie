import { Ground } from '../ground';
import type { FloorPlan } from '../plan-types';
import { Scan } from '../scan';
import type { StructureFinish } from '../structure-types';
import type { Colour } from './brush';
import type { Stone } from './stones';

// What the floor of a room is laid in, where it is not flags; its colour and that of its walls; whether those are
// plastered, so that no courses are seen; and how much of the light that is everywhere it has.
export interface Finish { floor: Colour; face: Colour; air: number; laid?: 'boards' | 'tiles' | 'setts' | 'chequer' | 'small';
  plain?: true }

// How each finish a room may have looks in a building of some stone: so much of its own colour, and the rest the
// building's, so that a pale room in a brown house is not the pale room of a grey one.
export class Finishes {
  private static readonly own: Record<StructureFinish, Finish & { much: number }> = {
    fair: { floor: [226, 218, 200], face: [232, 224, 206], air: 1.2, much: 0.72 },
    boards: { floor: [128, 82, 48], face: [206, 184, 148], air: 0.96, much: 0.75, laid: 'boards', plain: true },
    lime: { floor: [196, 192, 178], face: [222, 218, 204], air: 1.1, much: 0.7, plain: true },
    tiles: { floor: [142, 86, 62], face: [214, 200, 172], air: 1, much: 0.85, laid: 'tiles', plain: true },
    paving: { floor: [176, 168, 150], face: [186, 174, 150], air: 1.04, much: 0.5, laid: 'chequer' },
    setts: { floor: [112, 110, 106], face: [128, 122, 112], air: 0.9, much: 0.7, laid: 'setts' },
    rough: { floor: [70, 64, 60], face: [82, 74, 68], air: 0.74, much: 0.72 } };
  // Which finish each square of the plan has; none where it is as the rest is.
  private readonly on = new Map<number, Finish>();
  private constructor(plan: FloorPlan, stone: Stone) {
    const ground = new Ground(plan.width, plan.height), of = new Map<string, Finish>();
    for (const { id, finish, squares } of plan.rooms) {
      if (!finish) { continue; }
      const own = Finishes.of(finish, stone);
      of.set(id, own);
      for (const s of squares) { this.on.set(s, own); }
    }
    // A way through a wall is laid as the one of its rooms that has no boards is, as broad as it is.
    for (const { a, b, squares, mouth = [] } of plan.ways) {
      const [p, q] = [of.get(a), of.get(b)], own = p?.laid === 'boards' ? q : p;
      if (!own) { continue; }
      for (const s of squares) { this.lay(own, s, s + 1); }
      for (const line of mouth) {
        Scan.each(line, [plan.width, plan.height], (from, to) => { this.lay(own, from, to); });
      }
    }
    // A round wall leans into squares that are no room's.
    for (const { id, squares } of plan.rooms) {
      const own = of.get(id);
      for (const s of own ? squares : []) {
        for (const n of ground.round(s)) { if (!this.on.has(n)) { this.on.set(n, own!); } }
      }
    }
  }
  // A run of squares, where nothing is laid yet.
  private lay(own: Finish, from: number, to: number): void {
    for (let s = from; s < to; s++) { if (!this.on.has(s)) { this.on.set(s, own); } }
  }
  static in(plan: FloorPlan, stone: Stone): Finishes | undefined {
    return plan.rooms.some(r => r.finish) ? new Finishes(plan, stone) : undefined;
  }
  private static of(name: StructureFinish, { floor, face }: Stone): Finish {
    const { much, ...own } = this.own[name];
    return { ...own, floor: this.mixed(floor, own.floor, much), face: this.mixed(face, own.face, much) };
  }
  private static mixed(a: Colour, b: Colour, much: number): Colour {
    return [0, 1, 2].map(i => a[i]! + (b[i]! - a[i]!) * much) as unknown as Colour;
  }
  at(square: number): Finish | undefined { return this.on.get(square); }
}

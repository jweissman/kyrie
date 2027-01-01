import type { Point } from 'kyr-cartographer';
import type { Arena, Way } from './arena-types';

// A place on another storey, which is gone to by the ways there are.
export interface Bound { kind: string; at: Point }
interface Route { way: Way; far: number }

// The way from one storey to another over the stairs between them, the shortest as a bird goes it.
export class ArenaRoute {
  // How many ways are gone by at the most.
  private static readonly most = 5;
  constructor(private readonly find: (kind: string) => Arena | undefined,
    private readonly had: (key: string) => boolean) {}
  // The first way of it, from a place in an arena; nothing where there is none.
  first(arena: Arena, at: Point, to: Bound): Way | undefined { return this.best(arena, at, to, [arena.kind])?.way; }
  private best(arena: Arena, at: Point, to: Bound, been: readonly string[]): Route | undefined {
    let best: Route | undefined;
    for (const way of arena.spawns ?? []) {
      if (!way.to || !way.through || way.key && !this.had(way.key) || been.includes(way.to.arena)) { continue; }
      const next = this.find(way.to.arena), { way: by } = way.to, comes = next?.spawns?.find(s => s.id === by)?.at;
      if (!next || !comes) { continue; }
      const on = next.kind === to.kind ? ArenaRoute.far(comes, to.at)
        : been.length < ArenaRoute.most ? this.best(next, comes, to, [...been, next.kind])?.far : undefined;
      if (on === undefined) { continue; }
      const far = on + ArenaRoute.far(at, way.at);
      if (!best || far < best.far) { best = { way, far }; }
    }
    return best;
  }
  private static far([x, y]: Point, [a, b]: Point): number { return Math.hypot(x - a, y - b); }
  // Where somebody walks to who goes by a way: near the end of it, at the side away from where it is come in by.
  static end({ through, facing, at }: Way): Point {
    if (!through) { return at; }
    const [l, t, w, h] = through, x = l + w / 2, y = t + h / 2, near = 0.2, far = 1 - near;
    return ([[l + w * near, y], [x, t + h * near], [l + w * far, y], [x, t + h * far]] as const)[facing] ?? at;
  }
}

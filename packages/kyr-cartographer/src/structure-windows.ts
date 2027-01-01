import { Ground } from './ground';
import type { PlanWindow, Point, Side } from './plan-types';
import type { StoryName } from './relief/glass/story';
import { PlanWalls } from './plan-walls';
import type { Structure, StructureRoom, StructureThing } from './structure-types';

// Where the windows of a house are, and those of a church: along every wall of a room that has the open air on its
// other side, as many as it has room for, evenly, and none where a way or an event has gone through it, or where
// something tall stands against it. The record does not say them: they can be worked out from it.
export class StructureWindows {
  // How wide each is, and one to so many squares of a wall; and how much wall is left at each end of it.
  private static readonly plain = { wide: 1.1, every: 2.9 };
  // One of coloured glass is wider, and there are fewer of them.
  private static readonly stained = { wide: 1.5, every: 3.6 };
  private static readonly end = 0.7;
  // How far off the next room must be for there to be air between.
  private static readonly air = 3;
  // What a window would be behind.
  private static readonly tall: readonly StructureThing[] = ['shelf', 'hearth', 'rack', 'greatbed', 'nestboxes',
    'breadoven', 'coldoven', 'dryingrack', 'phials', 'scrollrack', 'printingpress', 'vestments'];
  private static readonly dark: readonly StructureRoom['was'][] = ['store', 'gallery'];
  static of({ rooms, ways, fixtures, theme, breaches = [] }: Structure, floor: number): PlanWindow[] {
    const house = theme === 'manor';
    if (!house && !rooms.some(r => r.finish === 'fair')) { return []; }
    // Open ground has no windows in it, and is air to those that look on it.
    const here = rooms.filter(r => (r.floor ?? 0) === floor && (r.use ?? r.was) !== 'garden');
    const mouths = [...ways.flatMap(w => w.mouth), ...breaches];
    return here.filter(r => house ? !this.dark.includes(r.use ?? r.was) : r.finish === 'fair').flatMap(room => {
      const fair = room.finish === 'fair';
      const { id, outline } = room, tall = fixtures.filter(f => f.room === id && this.tall.includes(f.kind));
      if (fair && room.window) { return [this.only(room, room.window)]; }
      return outline.flatMap((a, i) => {
        const b = outline[(i + 1) % outline.length]!, long = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const great = fair && long >= 8;
        const { wide, every } = great ? { wide: 2.55, every: 4.6 } : fair ? this.stained : this.plain;
        const side = this.side(outline, a, b), n = Math.floor((long - 2 * this.end) / every + 0.6);
        if (side === undefined || n < 1) { return []; }
        return Array.from({ length: n }, (_, k): PlanWindow => {
          const t = (this.end + (k + 0.5) * (long - 2 * this.end) / n) / long;
          const rose = great && k === Math.floor(n / 2);
          return { room: id, at: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], side,
            wide: rose ? 2.65 : wide, ...fair && { stained: true },
            ...great && { tracery: rose ? 'rose' : 'lancets' } };
        }).filter(w => this.clear(w, 0.8, ([x, y]) => !mouths.some(m => PlanWalls.holds(m, x, y)))
          && this.clear(w, -0.5, ([x, y]) => !tall.some(({ at: [l, t, across, down] }) => x > l && x < l + across
            && y > t && y < t + down))
          && [0.75, 1.5, this.air].every(far => this.clear(w, far, ([x, y]) =>
            !here.some(r => PlanWalls.holds(r.outline, x, y)))));
      });
    });
  }
  private static only({ id, outline }: StructureRoom, shows: StoryName): PlanWindow {
    const top = outline.reduce((least, [, y]) => Math.min(least, y), Infinity);
    const xs = outline.filter(([, y]) => y === top).map(([x]) => x).sort((a, b) => a - b);
    return { room: id, at: [(xs[0]! + xs.at(-1)!) / 2, top], side: 3, wide: 2.55, stained: true, tracery: 'lancets', shows };
  }
  // Which side of a room a straight wall of it is on.
  private static side(outline: readonly Point[], a: Point, b: Point): Side | undefined {
    if (a[0] !== b[0] && a[1] !== b[1]) { return undefined; }
    const [x, y] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    return Ground.sides.find(d => (Ground.dx[d] ? a[0] === b[0] : a[1] === b[1])
      && !PlanWalls.holds(outline, x + Ground.dx[d] / 4, y + Ground.dy[d] / 4));
  }
  // Whether something holds all along a window, so far out from it.
  private static clear({ at: [x, y], side, wide }: PlanWindow, far: number, is: (at: Point) => boolean): boolean {
    const [dx, dy] = [Ground.dx[side], Ground.dy[side]];
    return [-0.6, -0.3, 0, 0.3, 0.6].every(u => is([x + dx * far + dy * u * wide, y + dy * far + dx * u * wide]));
  }
}

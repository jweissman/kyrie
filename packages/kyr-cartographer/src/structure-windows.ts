import { Ground } from './ground';
import type { PlanHanging, PlanWindow, Point, Side } from './plan-types';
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
  private static readonly glazed = { wide: 2.22, every: 4.05 };
  private static readonly end = 0.7;
  // How far off the next room must be for there to be air between.
  private static readonly air = 3;
  // What a window would be behind.
  private static readonly tall: readonly StructureThing[] = ['armour', 'shelf', 'hearth', 'rack', 'greatbed', 'nestboxes',
    'breadstall', 'potstall', 'flowerstall', 'bookstall', 'cheesestall', 'rosebower', 'topiary', 'slates',
    'smithforge', 'bellframe', 'toolrail', 'fishstall', 'washingline', 'netrack', 'fruitstall', 'silkstall', 'spicestall', 'spinningwheel', 'balance',
    'foldingscreen', 'reliquary', 'breadoven', 'coldoven', 'dryingrack', 'phials', 'scrollrack', 'printingpress', 'vestments'];
  private static readonly dark: readonly StructureRoom['was'][] = ['store', 'gallery'];
  static of({ rooms, ways, fixtures, theme, breaches = [] }: Structure, floor: number): PlanWindow[] {
    const house = theme === 'manor';
    if (!house && !rooms.some(r => r.finish === 'fair' || r.glazing)) { return []; }
    // Open ground has no windows in it, and is air to those that look on it.
    const here = rooms.filter(r => (r.floor ?? 0) === floor && (r.use ?? r.was) !== 'garden');
    const mouths = [...ways.flatMap(w => w.mouth), ...breaches];
    return here.filter(r => r.finish === 'fair' || (r.glazing && floor >= 0)
      || (house && !this.dark.includes(r.use ?? r.was))).flatMap(room => {
      const fair = room.finish === 'fair', glazing = !fair && floor >= 0 ? room.glazing : undefined;
      const { id, outline } = room, tall = fixtures.filter(f => f.room === id && this.tall.includes(f.kind));
      if (fair && room.window) { return [this.only(room, room.window)]; }
      return outline.flatMap((a, i) => {
        const b = outline[(i + 1) % outline.length]!, long = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const great = fair && long >= 8;
        const { wide, every } = glazing ? this.glazed
          : great ? { wide: 2.55, every: 4.6 } : fair ? this.stained : this.plain;
        const side = this.side(outline, a, b);
        const count = Math.floor((long - 2 * this.end) / every + 0.6);
        // The short straight faces of an octagonal tower can each take a single roundel.
        const n = glazing ? long < wide + 0.6 ? 0 : Math.max(count, 1) : count;
        if (side === undefined || n < 1) { return []; }
        const row = Array.from({ length: n }, (_, k): PlanWindow => {
          const t = (this.end + (k + 0.5) * (long - 2 * this.end) / n) / long;
          const rose = great && k === Math.floor(n / 2);
          return { room: id, at: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], side,
            wide: rose ? 2.65 : wide, ...(fair || glazing) && { stained: true },
            ...glazing && { glazing, repeat: i + k },
            ...great && { tracery: rose ? 'rose' : 'lancets' } };
        });
        return this.fitted(row, [a, b], w => this.clear(w, 0.8, ([x, y]) => !mouths.some(m => PlanWalls.holds(m, x, y)))
          && this.clear(w, -0.5, ([x, y]) => !tall.some(({ at: [l, t, across, down] }) => x > l && x < l + across
            && y > t && y < t + down))
          && [0.75, 1.5, this.air].every(far => this.clear(w, far, ([x, y]) =>
            !here.some(r => PlanWalls.holds(r.outline, x, y)))));
      });
    });
  }
  // When tall cupboards block the regular spacing, try one casement in the gap between them.
  private static fitted(row: PlanWindow[], [a, b]: [Point, Point], clear: (w: PlanWindow) => boolean): PlanWindow[] {
    const open = row.filter(clear), first = row[0]!;
    if (open.length || !first.glazing) { return open; }
    const dx = b[0] - a[0], dy = b[1] - a[1], length = Math.hypot(dx, dy);
    for (let j = 0; j <= length - first.wide - 0.6; j++) {
      for (const s of [-1, 1]) {
        const t = 0.5 + s * j / 2 / length;
        const w: PlanWindow = { ...first, at: [a[0] + t * dx, a[1] + t * dy] };
        if (clear(w)) { return [w]; }
      }
    }
    return [];
  }
  // Subtract occupied lengths along each straight run. The best span on each face stays with the
  // wall through a turn. A free stretch of wall need not cost a square of floor.
  static hangings(record: Structure, floor: number, panes: readonly PlanWindow[]): PlanHanging[] {
    const out: PlanHanging[] = [];
    for (const { id, outline, floor: level = 0, hanging: cloth, wall, piers = [] } of record.rooms) {
      if (!cloth || level !== floor) { continue; }
      const high = wall ?? record.wall ?? 1.05;
      if (high < 0.7) { continue; }
      const blocked = [...record.ways.flatMap(w => w.mouth), ...record.breaches ?? [], ...piers,
        ...record.fixtures.filter(f => f.room === id).map(({ at: [x, y, w, h] }): Point[] => [[x, y], [x + w, y + h]])];
      const bounds = blocked.map(line => this.bounds(line));
      const best = new Map<Side, PlanHanging>();
      outline.forEach((a, i) => {
        const b = outline[(i + 1) % outline.length]!, side = this.side(outline, a, b);
        if (side === undefined) { return; }
        const u = side % 2 ? 0 : 1, v = u ? 0 : 1;
        const gaps = panes.filter(p => p.room === id && p.side === side && Math.abs(a[v] - p.at[v]) < 0.2)
          .map(({ at, wide }): Point => [at[u] - wide / 2, at[u] + wide / 2]);
        for (const [low, high] of bounds) {
          if (low[v] > a[v] + 0.5 || high[v] < a[v] - 0.5) { continue; }
          gaps.push([low[u], high[u]]);
        }
        const end = Math.max(a[u], b[u]) - 0.3;
        let from = Math.min(a[u], b[u]) + 0.3;
        for (const [lo, hi] of [...gaps.sort(([x], [y]) => x - y), [end + 0.12, end] as const]) {
          const to = Math.min(end, lo - 0.12), span = to - from;
          if (span >= 0.9 && span > (best.get(side)?.wide ?? 0)) {
            const mid = (from + to) / 2, at: Point = u ? [a[v], mid] : [mid, a[v]];
            best.set(side, { room: id, at, side, wide: span, high, cloth });
          }
          from = Math.max(from, hi + 0.12);
          if (from >= end) { break; }
        }
      });
      for (const h of best.values()) { out.push(h); }
    }
    return out;
  }
  private static bounds(line: readonly Point[]): [Point, Point] {
    let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
    for (const [x, y] of line) {
      left = Math.min(left, x); right = Math.max(right, x);
      top = Math.min(top, y); bottom = Math.max(bottom, y);
    }
    return [[left, top], [right, bottom]];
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

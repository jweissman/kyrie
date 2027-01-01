import type { Point } from 'kyr-cartographer';
import { ArenaDeck } from './arena-deck';
import { ArenaEye, type Seeing } from './arena-eye';
import type { ArenaFloors } from './arena-floors';
import { ArenaHidden } from './arena-hidden';
import type { ArenaLens } from './arena-lens';
import type { Storey, Storeys } from './arena-painter';
import type { Bound } from './arena-route';
import type { Arena, Box } from './arena-types';

// How a place is seen: its lens, the view's size, and the canvas's points to one of the page's.
interface Seen { lens: ArenaLens; size: readonly [number, number]; points: number }
type Thin = ReturnType<typeof ArenaHidden.next>;

// The other storeys of the building that an arena is one of, as they are seen from it, and what is built there: told
// anew for each frame.
export class ArenaStoreys {
  // How far about whoever goes beneath a storey it is thinned, in squares, and how much of it goes.
  private static readonly wide = 6.5;
  private static readonly gone = 0.9;
  private readonly hidden: ArenaHidden;
  private readonly thin = new Map<string, Thin>();
  private constructor(private readonly arena: Arena, private readonly floors: ArenaFloors,
    private readonly own: NonNullable<Arena['storeyed']>) {
    this.hidden = new ArenaHidden(own.masses ?? [], own.up);
  }
  static of(arena: Arena, floors: ArenaFloors): ArenaStoreys | undefined {
    return arena.storeyed && new ArenaStoreys(arena, floors, arena.storeyed);
  }
  // by: whoever is not to be hidden, whoever plays there first; ms: how long it is since the last frame.
  laid(seen: Seen, by: readonly [Point, ...Point[]], ms: number): { storeys: Storeys; more: boolean } {
    const { own, floors, arena } = this, { size, points } = seen, those = floors.all.filter(f => f.arena !== arena);
    const left = this.hidden.left(by, ms);
    let more = false;
    const all = those.map(({ arena: one, up, tiles, pieces }): { up: number; storey: Storey } => {
      const over = up - own.up, lens = ArenaEye.storey(seen.lens, size, over), [x, y] = lens.view([0, 0]);
      const laid = [tiles, ...pieces].map(t => t.laid(lens, size, points)), [wide, tall] = size;
      const hole = over > 0 ? this.hole(one, seen, { up: over, by, ms }) : undefined;
      more ||= laid.some(l => l.more);
      return { up, storey: { arena: one, at: this.at(one), tiles: laid.flatMap(l => l.tiles),
        view: { x: x * points, y: y * points, scale: lens.scale * points, wide: wide * points, tall: tall * points },
        ...hole && { hole, solid: this.solid(up, lens, points) } } };
    });
    return { more: more || this.hidden.more || this.thin.size > 0, storeys: {
      under: all.filter(s => s.up < own.up).map(s => s.storey), over: all.filter(s => s.up > own.up).map(s => s.storey),
      own: this.at(arena), focal: ArenaEye.focal(size) * points, left,
      about: this.about(seen, by[0]) } };
  }
  // The ground that a storey lies on, as far as it is not opened itself.
  private solid(up: number, lens: Seeing, points: number): Box[] {
    return (this.own.masses ?? []).flatMap(({ ground, to, outline }, i) => {
      if (!ground || to !== up || !this.hidden.whole(i)) { return []; }
      const [x, y] = lens.view(outline[0]!), [right, under] = lens.view(outline[2]!);
      return [[x * points, y * points, (right - x) * points, (under - y) * points] as const];
    });
  }
  private about({ lens, points }: Seen, at: Point): readonly [number, number, number] {
    const [x, y] = lens.view(at);
    return [x * points, (y - 0.8 * lens.scale) * points, ArenaStoreys.wide * lens.scale * points];
  }
  // Its place among them, the lowest first.
  private at({ kind }: Arena): number { return this.own.all.findIndex(s => s.arena === kind); }
  // Where a storey is thinned about whoever plays, while they are beneath it.
  private hole(one: Arena, seen: Seen, { up, by: [at], ms }: { up: number; by: readonly [Point, ...Point[]];
    ms: number }): Storey['hole'] {
    const now = ArenaHidden.next(this.thin.get(one.kind), ArenaStoreys.covers(one, at, up), ms);
    if (!now) { this.thin.delete(one.kind); return undefined; }
    this.thin.set(one.kind, now);
    return [...this.about(seen, at), ArenaStoreys.gone * (1 - now.part)];
  }
  // Whether any of its floor is drawn about a place so far under it, or of the stone that carries it.
  private static covers(one: Arena, [x, y]: Point, up: number): boolean {
    const down = y + ArenaEye.rise * up;
    return [-1.5, 0, 1.5].some(a => [-2.4, -1.2, 0, 1].some(b => ArenaDeck.holds(one, [x + a, down + b])));
  }
  // How far down a floor may be and still be gone to by pointing at it: one storey. What is lower is seen through fog.
  private static readonly plain = 4.5;
  // Which other storey is pointed at, and where on it: the highest that is drawn there and not thinned; nothing where
  // that is the one that is stood on, or a building, or is too far down.
  pressed({ lens, size }: Pick<Seen, 'lens' | 'size'>, point: Point, by: Point): Bound | undefined {
    const { own, floors } = this;
    for (const { arena, up } of [...floors.all].sort((a, b) => b.up - a.up)) {
      const at = ArenaEye.storey(lens, size, up - own.up).square(point);
      if (!ArenaDeck.holds(arena, at) || this.opened(arena, point, lens.view(by), lens.scale)) { continue; }
      const here = arena === this.arena || own.up - up > ArenaStoreys.plain
        || this.hidden.stands(high => ArenaEye.storey(lens, size, high - own.up).square(point), up);
      return here ? undefined : { kind: arena.kind, at };
    }
    return undefined;
  }
  // Whether a storey is thinned at a point of the page, whoever goes beneath it being at another.
  private opened({ kind }: Arena, [x, y]: Point, [a, b]: Point, scale: number): boolean {
    const now = this.thin.get(kind);
    return !!now && now.part < 0.5 && Math.hypot(x - a, y - b + 0.8 * scale) < ArenaStoreys.wide * 0.7 * scale;
  }
}

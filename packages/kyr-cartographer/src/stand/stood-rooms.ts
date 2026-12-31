import { Ground } from '../ground';
import type { Box, Point, Side } from '../plan-types';
import type { StructureMark } from '../structure-types';
import type { AskedStandRoom, StoodFloor, StoodStair } from './stood-asked';
import { StoodLines } from './stood-lines';

// The rooms of one floor as they stand: the shape of each, which end of it is its head, and what lies on it.
export class StoodRooms {
  // How deep the ground before an altar is, where a church is long enough to have it apart.
  private static readonly chancel = 5;
  private static readonly long = 14;
  // How broad a garden is that has paths across it.
  private static readonly broad = 9;
  // The squares of each room that its ways come into, the one it is come to by first.
  private readonly doors = new Map<string, Point[]>();
  private readonly outlines = new Map<string, Point[]>();
  constructor(private readonly rooms: ReadonlyMap<string, AskedStandRoom>, private readonly floor: StoodFloor) {
    for (const { way: { a, b }, squares } of floor.lanes) {
      for (const [id, at] of [[a, squares[0]!], [b, squares.at(-1)!]] as const) {
        this.doors.set(id, [...this.doors.get(id) ?? [], at]);
      }
    }
  }
  has(id: string): boolean { return this.floor.at.has(id); }
  private at(id: string): Box { return this.floor.at.get(id)!; }
  // The end of a long room that is away from where one comes in.
  head(id: string): Side {
    const [x, y, w, h] = this.at(id), [px, py] = this.doors.get(id)?.[0] ?? [x, y + h];
    return w >= h ? px - x < w / 2 ? 0 : 2 : py - y < h / 2 ? 1 : 3;
  }
  outline(id: string): readonly Point[] {
    const had = this.outlines.get(id);
    if (had) { return had; }
    const at = this.at(id), { round, apse } = this.rooms.get(id)!, [x, y, w, h] = at;
    const line = round && w === h && w % 2 ? StoodLines.round([x + w / 2, y + h / 2], [w / 2 / Math.cos(Math.PI / 8),
      w / 2 / Math.cos(Math.PI / 8)], 8, Math.PI / 8) : (apse && this.apse(id, at)) || StoodLines.box(at);
    this.outlines.set(id, line);
    return line;
  }
  // A half round at the head of it, unless a door is where the wall would bend.
  private apse(id: string, [x, y, w, h]: Box): Point[] | undefined {
    const d = this.head(id), half = (d % 2 ? w : h) / 2;
    const clear = (this.doors.get(id) ?? []).every(([px, py]) => (d === 0 ? x + w - px - 1 : d === 1 ? y + h - py - 1
      : d === 2 ? px - x : py - y) >= half);
    if (!clear || Math.max(w, h) < half + 3) { return undefined; }
    const cx = d % 2 ? x + w / 2 : d === 0 ? x + w - half : x + half;
    const cy = d % 2 ? d === 1 ? y + h - half : y + half : y + h / 2;
    const arc = Array.from({ length: 13 }, (_, i): Point => {
      const a = d * Math.PI / 2 - Math.PI / 2 + i * Math.PI / 12;
      return [StoodLines.near(cx + half * Math.cos(a)), StoodLines.near(cy + half * Math.sin(a))];
    });
    const back: readonly Point[] = d === 3 ? [[x + w, y + h], [x, y + h]] : d === 1 ? [[x, y], [x + w, y]]
      : d === 0 ? [[x, y + h], [x, y]] : [[x + w, y], [x + w, y + h]];
    return [...arc, ...back];
  }
  // So much of a room from its head down, the whole width of it or so much about its middle.
  private part([x, y, w, h]: Box, head: Side, [from, to]: Point, wide?: number): Box {
    const across = head % 2 ? w : h, broad = wide ?? across, off = (across - broad) / 2;
    return head === 3 ? [x + off, y + from, broad, to - from] : head === 1 ? [x + off, y + h - to, broad, to - from]
      : head === 2 ? [x + from, y + off, to - from, broad] : [x + w - to, y + off, to - from, broad];
  }
  // A stair down in the floor of a room: before the tiles of its altar, or at its head where it has none.
  stair(id: string, long: number): Pick<StoodStair, 'at' | 'down'> {
    const at = this.at(id), head = this.head(id), across = head % 2 ? at[2] : at[3], along = head % 2 ? at[3] : at[2];
    const from = along > StoodRooms.long ? StoodRooms.chancel : 1;
    return { at: this.part(at, head, [from, from + long], across % 2 ? 3 : 2), down: head };
  }
  // What lies on the floor of each, the ground first.
  marks(id: string, stair?: StoodStair): StructureMark[] {
    const { lies, laid = [] } = this.rooms.get(id)!, at = this.at(id), [x, y, w, h] = at;
    const middle: Point = [x + w / 2, y + h / 2];
    const line = this.outline(id), out: StructureMark[] = lies ? [{ at: line, lies }] : [], head = this.head(id);
    const long = Math.max(w, h), deep = laid.includes('chancel') && long > StoodRooms.long ? StoodRooms.chancel : 0;
    if (laid.includes('cross') && Math.min(w, h) >= StoodRooms.broad) {
      out.push({ at: StoodLines.box([x, middle[1] - 0.8, w, 1.6]), lies: 'path' }, { at: StoodLines.box([middle[0] - 0.8, y, 1.6, h]),
        lies: 'path' }, { at: StoodLines.round(middle, [2.4, 2.4], 20), lies: 'path' });
    }
    for (const path of laid.includes('trodden') ? this.trodden(id, middle) : []) { out.push(path); }
    if (laid.includes('pool')) { out.push({ at: StoodLines.round(middle, [w / 2 - 1.2, h / 2 - 1.2], 18), lies: 'water' }); }
    if (deep) { out.push({ at: StoodLines.within(line, this.part(at, head, [0, deep])), lies: 'tile' }); }
    if (laid.includes('carpet')) {
      const from = stair ? deep + stair.at[head % 2 ? 3 : 2] + 0.4 : deep ? 2.6 : 1;
      out.push({ at: StoodLines.box(this.part(at, head, [from, long - (deep ? 0 : 1)], 1.4)), lies: 'carpet' });
    }
    return out;
  }
  // From the wall by each door that is gone through, and not only gone into, to the middle.
  private trodden(id: string, middle: Point): StructureMark[] {
    const [x, y, w, h] = this.at(id), as = { lies: 'earth', tone: 1 } as const;
    return [...this.floor.lanes].flatMap(({ way: { a, b }, squares }): StructureMark[] => {
      const { walk, arched, open, keep } = this.rooms.get(a === id ? b : a)!;
      if ((a !== id && b !== id) || !(walk ?? arched ?? open ?? keep)) { return []; }
      const [u, v] = a === id ? squares[0]! : squares.at(-1)!;
      return [{ at: [[StoodRooms.out(u, x, w), StoodRooms.out(v, y, h)], middle], ...as, line: true, wide: 1.6 }];
    }).concat({ at: StoodLines.round(middle, [2.4, 2.4], 20), ...as });
  }
  // The middle of a square; or of one by a wall, where the wall is.
  private static out(at: number, from: number, long: number): number {
    return at === from ? at : at === from + long - 1 ? at + 1 : at + 0.5;
  }
  // A hole in the floor of a room, one square broad and two long, going down to the wall: by the corner that is
  // farthest from its doors and from every stair there is in it, and clear of the walls at its head and foot.
  hatch(id: string, stairs: readonly StoodStair[]): Pick<StoodStair, 'at' | 'down'> {
    const [x, y, w, h] = this.at(id), held = stairs.filter(({ way: { a, b } }) => a === id || b === id)
      .map(({ at: [u, v, p, q] }): Point => [u + p / 2, v + q / 2]), from = [...this.doors.get(id) ?? [], ...held];
    const [u, v] = ([[x, y + 2], [x + w - 2, y + 2], [x, y + h - 2], [x + w - 2, y + h - 2]] as const)
      .reduce((p, q) => StoodRooms.off(q, from) > StoodRooms.off(p, from) ? q : p);
    return { at: [u, v, 2, 1], down: u === x ? 2 : 0 };
  }
  // How far a square is from the nearest of some.
  private static off([x, y]: Point, all: readonly Point[]): number {
    return all.reduce((n, [u, v]) => Math.min(n, Math.hypot(u - x, v - y)), Infinity);
  }
  // The ground a stair and whoever comes to it need clear.
  static kept({ at, down }: StoodStair): Box {
    const back = Ground.back(down), [x, y, w, h] = at;
    return [x - (back === 2 ? 1 : 0), y - (back === 3 ? 1 : 0), w + (back % 2 ? 0 : 1), h + (back % 2 ? 1 : 0)];
  }
}

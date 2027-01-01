import type { Chance, PlaceCell, PlaceThrough, Point, Side, StructureMark, StructureMass,
  StructureThing } from 'kyr-cartographer';
import { Squares, type Rect } from './squares';
import type { Ward } from './ward';

// What goes over one side of a cell, and whether the ward on the other side of it is made too.
export interface SiteEdge { through: readonly PlaceThrough[]; near: boolean; great?: true }
type Look = Partial<Omit<StructureMass, 'id' | 'outline' | 'from' | 'to'>>;
// Where something goes over a side: how far along that it begins, and how wide it is.
type Along = readonly [from: number, wide: number];

// The ground of one ward, as an idea lays it out: in squares from its own corner, and in storeys over its own street,
// whichever level of the city that is. What the idea puts nowhere else is done here by rule: every walk is carried,
// and what goes out of it goes out where its edge says.
export class WardSite {
  static readonly wide = 64;
  private static readonly names = ['the quays', 'the low streets', 'the walks', 'the high streets', 'the high walks'];
  private readonly walks = new Map<number, Rect[]>();
  private readonly built: { rect: Rect; to: number }[] = [];
  private readonly arches: { level: number; rect: Rect }[] = [];
  readonly cell: PlaceCell;
  readonly edges: readonly SiteEdge[];
  readonly chance: Chance;
  private readonly corner: Point;
  constructor(private readonly ward: Ward, { cell, edges, corner, chance }: { cell: PlaceCell;
    edges: readonly SiteEdge[]; corner: Point; chance: Chance }) {
    this.cell = cell; this.edges = edges; this.corner = corner; this.chance = chance;
    // A street that is above the lowest stands on the hill's own stone.
    if (cell.ground > 1) { ward.mass(this.at([0, 0, 64, 64]), [0, cell.ground - 1]); }
  }
  private floor(level: number): number { return level + this.cell.ground - 1; }
  private at([x, y, w, h]: Rect): Rect { return [x + this.corner[0], y + this.corner[1], w, h]; }
  private point([x, y]: Point): Point { return [x + this.corner[0], y + this.corner[1]]; }
  level(level: number, floored: readonly Rect[], open: readonly Rect[] = []): this {
    const floor = this.floor(level), name = WardSite.names[floor + 1]!;
    this.walks.set(level, [...this.walks.get(level) ?? [], ...floored]);
    this.ward.level(floor, [name.replace('the ', '').replace(' ', '_'), name], floored.map(r => this.at(r)),
      open.map(r => this.at(r)));
    return this;
  }
  mass(rect: Rect, [from, to]: readonly [number, number], look: Look = {}): this {
    const up = this.cell.ground - 1, { doors } = look;
    this.built.push({ rect, to });
    this.ward.mass(this.at(rect), [from + up, to + up], { ...look,
      ...doors && { doors: doors.map(d => ({ at: this.point(d.at), floor: this.floor(d.floor) })) } });
    return this;
  }
  // An arch that carries a level over what is open under it.
  arch(level: number, [x, y, w, h]: Rect, along: 0 | 1): this {
    const [a, b]: [Point, Point] = along ? [[x + w / 2, y], [x + w / 2, y + h]] : [[x, y + h / 2], [x + w, y + h / 2]];
    this.arches.push({ level, rect: [x, y, w, h] });
    this.ward.span(this.floor(level), [this.point(a), this.point(b)], along ? w : h);
    return this;
  }
  mark(level: number, rect: Rect, mark: Omit<StructureMark, 'at' | 'floor'>): this {
    this.ward.mark(this.floor(level), this.at(rect), mark);
    return this;
  }
  line(level: number, at: readonly Point[], mark: Omit<StructureMark, 'at' | 'floor'>): this {
    this.ward.shape(this.floor(level), at.map(p => this.point(p)), mark);
    return this;
  }
  stair(id: string, upper: number, rect: Rect, down: Side): this {
    this.ward.stair(`${this.cell.id.replaceAll(' ', '_')}_${id}`, this.floor(upper), this.at(rect), down);
    return this;
  }
  thing(kind: StructureThing, level: number, [x, y, w = 1, h = 1]: readonly [number, number, number?, number?],
    facing: Side = 1): this {
    this.ward.thing(kind, this.floor(level), [x + this.corner[0], y + this.corner[1], w, h], facing);
    return this;
  }
  // Where a level of it goes over a side, if it does there.
  over(side: Side, level: number): Along | undefined {
    const one = this.edges[side]!.through.find(t => t.kind !== 'water' && t.level === level + this.cell.ground);
    return one && [Math.round(one.at - one.wide / 2), Math.round(one.wide)];
  }
  // What one goes out by over the east or the west side, from a stretch of the same level that goes up and down the
  // page: along the edge's own line to it, and so to wherever the level is gone on.
  arm(level: number, side: 0 | 2, stretch: Rect): this {
    const one = this.over(side, level), [x, y, w, h] = stretch;
    if (!one) { return this; }
    const [from, wide] = one, top = Math.min(from, y), foot = Math.max(from + wide, y + h);
    return this.level(level, [side ? [0, from, x, wide] : [x + w, from, 64 - x - w, wide], [x, top, w, foot - top]]);
  }
  // Every end of it that no other ward goes on from; and under every walk, where nothing else is, stone.
  done(): void {
    for (const side of [0, 1, 2, 3] as const) {
      const { through, near } = this.edges[side]!;
      for (const { kind, level, at, wide } of near ? [] : through) {
        if (kind === 'water') { continue; }
        const from = Math.round(at - wide / 2), w = Math.round(wide);
        const rect: Rect = side % 2 ? [from, side === 1 ? 62 : 1, w, 1] : [side ? 1 : 62, from, 1, w];
        this.ward.end(level - 1, this.at(rect));
      }
    }
    for (const [level, floored] of this.walks) { if (level > 0) { this.carried(level, floored); } }
  }
  private carried(level: number, floored: readonly Rect[]): void {
    const under = [...this.walks].flatMap(([l, rects]) => l < level ? rects : []);
    const bare = new Squares([64, 64], floored).less(under)
      .less(this.built.filter(({ to }) => to >= level).map(({ rect }) => rect))
      .less(this.arches.filter(a => a.level === level).map(({ rect }) => rect));
    for (const rect of bare.rects()) { this.mass(rect, [0, level]); }
  }
  // What of its ground is neither gone on nor built on, as oblongs: the idea has forgotten it.
  forgotten(): Rect[] {
    return new Squares([64, 64], [[0, 0, 64, 64]]).less([...this.walks.values()].flat())
      .less(this.built.map(({ rect }) => rect)).rects();
  }
}

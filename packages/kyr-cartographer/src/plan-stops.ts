import { Traces } from './traces';
import type { FloorPlan, PlanLeaving, Point } from './plan-types';
import { Candles } from './candles';
import { PlanSolids } from './plan-solids';
import { Reach } from './reach';
import { LowWalls } from './relief/low-walls';
import { Sheet } from './relief/sheet';
import { Scan } from './scan';
import type { StructureMark, StructureThing } from './structure-types';
import { TreeRoots } from './tree/tree-roots';

// What a thing stops: nothing; a step alone, as what is low or lies open does; or a bolt as well.
export type Stop = 'nothing' | 'step' | 'both';
// fine: how many points to a square. stops: what each kind of thing or ground stops, where whoever asks would have it
// otherwise.
export interface StopsAsked { fine?: number; stops?: Partial<Record<StructureThing | StructureMark['lies'], Stop>> }

// Where one can stand on a plan, what stops a step there and what stops a bolt, with nothing drawn: two grids of the
// whole plan, row by row, so many points to a square, each 0 where it is open and 1 where it is not. The walls are
// where the painting has them, ragged or straight, since both are made of the one paper (Sheet).
export class PlanStops {
  static readonly fine = 8;
  // What is not told of here stops a step, and lets a bolt over it.
  private static readonly by: NonNullable<StopsAsked['stops']> = { water: 'step', lava: 'step', web: 'nothing',
    tor: 'both', hoodoo: 'both', serac: 'both', basalt: 'both', flowstone: 'both', tidepool: 'step',
    bracken: 'nothing', heather: 'nothing', fireweed: 'nothing', iris: 'nothing', bulrush: 'nothing',
    glowcaps: 'nothing', pricklypear: 'step', bamboo: 'step',
    roots: 'nothing', bones: 'nothing', rubble: 'nothing', mushroom: 'nothing', flowers: 'nothing', lily: 'nothing',
    quaygate: 'both', fellgate: 'both', courtarch: 'both', boughgate: 'both', statearch: 'both', sailgate: 'both',
    bracketlamp: 'nothing', fishsign: 'nothing', anchorsign: 'nothing', innsign: 'nothing',
    smithforge: 'both', slates: 'both', carrel: 'both', bellframe: 'both', topiary: 'both',
    foldingscreen: 'both', reliquary: 'both',
    armour: 'both', koi: 'nothing', rathole: 'nothing', pillar: 'both', statue: 'both', shelf: 'both', rack: 'both', hearth: 'both', spike: 'both',
    tree: 'both', cypress: 'both', fir: 'both', palm: 'both', blossom: 'both', willow: 'both', oldtree: 'both',
    obelisk: 'both', idol: 'both', crystal: 'both', gem: 'both', basin: 'nothing', bed: 'nothing', iceform: 'both',
      bell: 'both', orrery: 'both', tank: 'both', turbine: 'both', machine: 'both', panel: 'both',
    greatthrone: 'both', sunthrone: 'both', cage: 'both' };
  readonly wide: number;
  readonly tall: number;
  readonly step: Uint8Array;
  readonly bolt: Uint8Array;
  // bare: the same floor's, found already, with nothing standing on it.
  private constructor(plan: FloorPlan, readonly fine: number,
    private readonly stops: NonNullable<StopsAsked['stops']>, bare?: PlanStops) {
    if (bare) {
      this.wide = bare.wide; this.tall = bare.tall; this.step = bare.step.slice(); this.bolt = bare.bolt.slice();
      return;
    }
    const sheet = new Sheet(plan, fine, { left: 0, top: 0, across: plan.width, down: plan.height });
    const { open, within, wide, tall } = sheet, low = LowWalls.of(sheet);
    this.wide = wide; this.tall = tall;
    this.step = new Uint8Array(wide * tall);
    for (let s = 0; s < this.step.length; s++) { if (!(open.at[s]! > 0.5)) { this.step[s] = 1; } }
    if (!plan.shapes && plan.made !== 'built') { this.worn(plan); }
    // With no walls, what is about a floor is lower than it is, and a bolt goes over.
    this.bolt = plan.shapes?.wall === 0 ? new Uint8Array(wide * tall) : this.step.slice();
    if (low) { this.lowered(low); }
    for (const { square } of plan.doors.filter(d => d.shut)) {
      this.box([square % plan.width, Math.floor(square / plan.width), 1, 1], 'both');
    }
    // Of a way off it that is shut nothing is open but what is the room's.
    for (const line of plan.leaving.flatMap(l => l.shut && !l.inside ? l.mouth ?? [] : [])) {
      Scan.each(line.map(([x, y]): Point => [x * fine, y * fine]), [wide, tall], (from, to) => {
        for (let s = from; s < to; s++) { if (within.at[s]! <= 0.5) { this.step[s] = 1; this.bolt[s] = 1; } }
      });
    }
    for (const line of plan.rooms.flatMap(r => r.wells ?? [])) {
      const shape = line.map(([x, y]): Point => [x * fine, y * fine]);
      Scan.each(shape, [wide, tall], (from, to) => {
        for (let s = from; s < to; s++) { if (this.step[s]) { this.bolt[s] = 0; } }
      });
    }
    // A pier stops a bolt wherever it stands.
    for (const line of plan.rooms.flatMap(r => r.piers ?? [])) {
      const shape = line.map(([x, y]): Point => [x * fine, y * fine]);
      Scan.each(shape, [wide, tall], (from, to) => { this.bolt.fill(1, from, to); });
    }
    for (const l of plan.leaving.filter(one => one.inside && one.by === 'stair' && one.mouth)) { this.kerbed(l); }
    this.lying(plan.shapes?.marks ?? []);
    for (const tree of plan.shapes?.trees ?? []) { this.rooted(TreeRoots.of(tree)); }
  }
  // Over a wall that is looked over a bolt goes too.
  private lowered(low: LowWalls): void {
    const { wide, tall, bolt } = this, row = new Float32Array(wide);
    for (let y = 0, s = 0; y < tall; y++) {
      low.read(y, row);
      for (let x = 0; x < wide; x++, s++) { if (row[x]! < LowWalls.over) { bolt[s] = 0; } }
    }
  }
  // Puts more things on it, each where it stops what it does.
  stand(things: Pick<FloorPlan, 'fixtures'>): this {
    for (const { kind, foot, round } of PlanSolids.of(things)) {
      const stop = this.of(kind) ?? 'step', [x, y, w, h] = foot;
      if (kind === 'washingline' || kind === 'netrack') {
        // Only the two feet touch the ground. The line passes overhead.
        for (const offset of [0, Math.max(w, h) - 0.2]) {
          this.box(w > h ? [x + offset, y, 0.2, h] : [x, y + offset, w, 0.2], stop);
        }
      } else if (kind === 'candles') {
        for (const [a, b] of Candles.feet) { this.round([x + w / 2 + a, y + h / 2 + b], Candles.radius, stop); }
      } else if (round) { this.round([x + w / 2, y + h / 2], w / 2, stop); } else { this.box(foot, stop); }
    }
    return this;
  }
  static of(plan: FloorPlan, { fine = this.fine, stops }: StopsAsked = {}): PlanStops {
    const by = { ...this.by, ...stops }, { had } = this;
    const bare = had?.stops.fine === fine && this.same(had.plan, plan) && this.same(had.stops.stops, by) ? had.stops
      : new PlanStops(plan, fine, by);
    this.had = { plan, stops: bare };
    return new PlanStops(plan, fine, by, bare).stand(plan);
  }
  // The floor last asked of, with nothing standing on it: the walls of a place are found once for all that is asked of
  // it with one thing or another there, which for a great hall is the most of a second each time.
  private static had?: { plan: FloorPlan; stops: PlanStops };
  // Whether two are made of the same parts, whatever stands on them.
  private static same<T extends object>(a: T, b: T): boolean {
    const parts = new Set([...Object.keys(a), ...Object.keys(b)]) as Set<keyof T>;
    return [...parts].every(part => part === 'fixtures' || a[part] === b[part]);
  }
  private of(kind: StructureThing | StructureMark['lies']): Stop | undefined { return this.stops[kind]; }
  // A way through rock that was cut or worn is a square wide with an uneven edge to it: a body goes along it all the
  // same, and rubs its shoulders; and so it does over the squares of a room that are about its end.
  private worn({ ways, rooms, width }: FloorPlan): void {
    const { fine, wide } = this, floor = new Set(rooms.flatMap(r => r.squares));
    const ends = ways.flatMap(w => [w.squares[0]!, w.squares.at(-1)!]).flatMap(s => [-width, 0, width]
      .flatMap(row => [s + row - 1, s + row, s + row + 1])).filter(s => floor.has(s));
    for (const s of new Set([...ways.flatMap(w => w.squares), ...ends])) {
      const from = (Math.floor(s / width) * wide + s % width) * fine;
      for (let j = 0; j < fine; j++) { this.step.fill(0, from + j * wide, from + j * wide + fine); }
    }
  }
  // The foot of a great tree: its trunk stops all, and so does a root where it is as high as a man's waist; one as
  // high as a knee stops a step, and what is lower is gone over.
  private rooted({ at, from, thick, foot, tree: { at: [x, y], trunk } }: TreeRoots): void {
    this.round([x, y], trunk * TreeRoots.wide, 'both');
    for (let i = foot; i < at.length; i++) {
      const high = at[i]![2] + thick[i]!;
      if (from[i]! < 0 || high < 0.5) { continue; }
      this.round([x + at[i]![0], y + at[i]![1]], thick[i]! * 0.9, high > 1.15 ? 'both' : 'step');
    }
    this.closed([Math.floor(x - trunk * 2.6), Math.floor(y - trunk * 2.6), Math.ceil(trunk * 5.2)]);
  }
  // Between two roots nobody goes where a body of two squares does not fit or cannot come, or somebody could be shut in
  // there: of a square of the plan, what no such body stands over is stopped.
  private closed([left, top, size]: readonly [number, number, number]): void {
    const { fine, wide, tall, step } = this, n = 2 * fine, [l, t] = [Math.max(n, left * fine), Math.max(n, top * fine)];
    const [r, f] = [Math.min(wide - n, (left + size) * fine), Math.min(tall - n, (top + size) * fine)];
    const reach = new Reach(this, 2);
    const edge = Array.from({ length: size }, (_, i): Point[] =>
      [[left + i, top], [left + i, top + size], [left, top + i], [left + size, top + i]]).flat();
    const far = reach.from(...edge.filter(([x, y]) => x > 1 && y > 1 && x < wide / fine - 1 && y < tall / fine - 1));
    const keep = new Uint8Array(wide * tall);
    for (let y = t - fine; y < f + fine; y++) {
      for (let s = y * wide + l - fine; s < y * wide + r + fine; s++) {
        if (far[s]! < 0) { continue; }
        for (let j = -fine; j < fine; j++) { keep.fill(1, s + j * wide - fine, s + j * wide + fine); }
      }
    }
    for (let y = t; y < f; y++) { for (let s = y * wide + l; s < y * wide + r; s++) { if (!keep[s]) { step[s] = 1; } } }
  }
  // A stair in a floor, down through it or up from it, is gone on to by its one end, and has a kerb along the rest.
  private kerbed({ at: [x, y, w, h], side }: PlanLeaving): void {
    const kerb = PlanStops.kerb, from = (side + 2) % 4;
    const sides = [[x + w, y - kerb, kerb, h + 2 * kerb], [x - kerb, y + h, w + 2 * kerb, kerb],
      [x - kerb, y - kerb, kerb, h + 2 * kerb], [x - kerb, y - kerb, w + 2 * kerb, kerb]] as const;
    for (const [i, one] of sides.entries()) { if (i !== from) { this.box(one, 'step'); } }
  }
  private static readonly kerb = 0.25;
  // What lies on the floor, each over those before it: planks over water are walked on.
  private lying(marks: readonly StructureMark[]): void {
    const { fine, wide, tall } = this, on = new Uint8Array(wide * tall);
    for (const { at, lies, line } of marks) {
      if (line || Traces.has(lies)) { continue; }
      const stop = this.of(lies) ?? 'nothing', as = stop === 'nothing' ? 0 : stop === 'step' ? 1 : 2;
      const shape = at.map(([x, y]): Point => [x * fine, y * fine]);
      Scan.each(shape, [wide, tall], (from, to) => { on.fill(as, from, to); });
    }
    for (let s = 0; s < on.length; s++) { if (on[s]) { this.step[s] = 1; if (on[s] === 2) { this.bolt[s] = 1; } } }
  }
  private box([x, y, w, h]: readonly [number, number, number, number], stop: Stop): void {
    this.put([x, y, x + w, y + h], stop, () => true);
  }
  private round([cx, cy]: Point, r: number, stop: Stop): void {
    this.put([cx - r, cy - r, cx + r, cy + r], stop, (x, y) => (x - cx) ** 2 + (y - cy) ** 2 <= r * r);
  }
  // Every point whose middle is within.
  private put([l, t, r, f]: readonly [number, number, number, number], stop: Stop,
    is: (x: number, y: number) => boolean): void {
    if (stop === 'nothing') { return; }
    const { fine, wide, tall, step, bolt } = this;
    for (let j = Math.max(0, Math.ceil(t * fine - 0.5)); j + 0.5 < f * fine && j < tall; j++) {
      for (let i = Math.max(0, Math.ceil(l * fine - 0.5)); i + 0.5 < r * fine && i < wide; i++) {
        if (!is((i + 0.5) / fine, (j + 0.5) / fine)) { continue; }
        step[j * wide + i] = 1;
        if (stop === 'both') { bolt[j * wide + i] = 1; }
      }
    }
  }
}

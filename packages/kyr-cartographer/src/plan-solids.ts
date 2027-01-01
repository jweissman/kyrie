import { Traditions } from './traditions';
import { Candles } from './candles';
import { Ground } from './ground';
import type { Box, FloorPlan, PlanFixture, Point, Side } from './plan-types';
import { PlanWalls } from './plan-walls';
import type { StructureThing } from './structure-types';

// A thing that stands on a floor as whoever draws it needs it: its foot on the floor and its height, both in squares of
// the plan, and whether it is round.
export interface Solid extends PlanFixture { foot: Box; high: number; round?: true }

// The feet of the things in the rooms: how much of its squares each takes, and how high it is.
export class PlanSolids {
  // How far a foot is kept from any wall.
  static readonly margin = 0.08;
  static readonly high: Partial<Record<StructureThing, number>> = { pillar: 0.75, tomb: 0.35, bier: 0.2, altar: 0.45,
    gabledchair: 1.11, pegchair: 0.94, latticechair: 1.09, bentchair: 1.09, bronzechair: 1.10, sailchair: 0.96,
    quaygate: 1.90, fellgate: 1.68, courtarch: 1.88, boughgate: 1.88, statearch: 1.94, sailgate: 1.66,
    tor: 1.18, hoodoo: 1.64, serac: 1.51, basalt: 1.55, tidepool: 0.4, flowstone: 1.32,
    handrail: 0.81, bracken: 0.56, pricklypear: 1.1, heather: 0.45, fireweed: 1.05, iris: 0.92,
    bulrush: 0.99, glowcaps: 0.92, bamboo: 1.42,
    statue: 0.8, brazier: 0.4, bench: 0.15, pew: 0.4, table: 0.3, stool: 0.2, bed: 0.175, shelf: 0.7, crate: 0.4,
    emptybarge: 1.1, ladenbarge: 1.1, fishstall: 1.8, fishbasket: 0.58, mooringpost: 0.79, waterbutt: 1,
    capstan: 0.83, washingline: 1.79, netrack: 1.79, bracketlamp: 1.84, fishsign: 1.84, anchorsign: 1.84, innsign: 1.84,
    oakdoor: 1.81, rainbarrel: 1.82, runnel: 0.11, cellarhatch: 0.48, shutterbox: 1.81,
    vinewall: 0.84, wicket: 1.03, milestone: 0.90,
    noticeboard: 1.68, hitchrail: 0.95, mountingblock: 0.55, bootscraper: 0.43, wellhouse: 2.12,
    streetshrine: 1.84, flowerbox: 0.73,
    breadstall: 1.8, potstall: 1.8, bookstall: 1.8, flowerstall: 1.8, cheesestall: 1.8,
    rosebower: 2.1, topiary: 1.6, birdbath: 1.04, carrel: 1.2, slates: 1.72, quadrant: 1.44,
    smithforge: 2.01, handpump: 1.5, washboard: 1, cobbler: 0.83, bellframe: 1.56, toolrail: 1.44, wheelbench: 0.81,
    fruitstall: 1.7, silkstall: 1.7, spicestall: 1.7, balance: 1.34, spinningwheel: 1.3, windlass: 0.97,
    counter: 0.77, pilgrimcot: 0.61, reliquary: 1.33, foldingscreen: 1.52, audiencechair: 1.06,
    windowseat: 0.66, dropcounter: 1.28,
    settle: 1, daybed: 0.78, foldingbench: 0.44, cedartub: 0.68, laver: 0.96, ewer: 1.28,
    chair: 0.72, armour: 1.35, wayside: 0.6,
    barrel: 0.45, urn: 0.3, fire: 0.05, throne: 0.5, rack: 0.55, anvil: 0.3, hearth: 0.6, chest: 0.35, spike: 0.55,
    mushroom: 0.15, piano: 0.5, billiard: 0.5, sofa: 0.4, greatbed: 0.45, plant: 0.4, cypress: 1.2, tree: 1.2,
    millstone: 0.52, sacks: 0.42, hay: 0.45, manger: 0.53, trough: 0.35, nestboxes: 0.86, handcart: 0.48,
    logs: 0.3, sawbench: 0.48, bellows: 0.46, grindstone: 0.62, quintain: 0.76, shields: 0.6, well: 0.42,
    breadoven: 0.8, kneadingboard: 0.46, washstand: 0.48, skep: 0.55, herbbed: 0.24, dryingrack: 0.83,
    alembic: 0.88, phials: 0.8, lectern: 0.66, writingdesk: 0.5, scrollrack: 0.72, printingpress: 0.96,
    telescope: 0.65, sundial: 0.54, font: 0.64, vestments: 0.74, worktable: 0.42, inlay: 0.4,
    effigy: 0.92, canopy: 1.2, instrument: 0.8, shrinework: 0.58, find: 0.08, highaltar: 0.52, kneeler: 0.6,
    coldoven: 0.8, rathole: 0.3, spilt: 0.25, drain: 0.06, candlestand: 0.9, oillamp: 1, litlamp: 1,
    jar: 0.66 };
  // What a thing leaves clear of its squares, seen from its back: on its left, behind it, on its right, before it.
  private static readonly apart: Partial<Record<StructureThing, readonly [number, number, number, number]>> = {
    tomb: [0.15, 0.125, 0.15, 0.125], bier: [0.1, 0.1, 0.1, 0.1], altar: [0.1, 0.15, 0.1, 0.15],
    bench: [0.1, 0.33, 0.1, 0.33], pew: [0.06, 0.24, 0.06, 0.24], table: [0.15, 0.1, 0.15, 0.1],
    rosebower: [0.15, 0.26, 0.15, 0.65], carrel: [0.07, 0.08, 0.07, 0.08],
    quadrant: [0.17, 0.48, 0.17, 0.48], wheelbench: [0.1, 0.22, 0.1, 0.22],
    oakdoor: [0.12, 0.08, 0.12, 0.18], rainbarrel: [0.1, 0.08, 0.1, 0.1], runnel: [0.23, 0.08, 0.23, 0.08],
    cellarhatch: [0.08, 0.08, 0.08, 0.08], shutterbox: [0.08, 0.08, 0.08, 0.42],
    vinewall: [0.04, 0.32, 0.04, 0.32], wicket: [0.04, 0.41, 0.04, 0.41], milestone: [0.18, 0.26, 0.18, 0.26],
    noticeboard: [0.13, 0.39, 0.13, 0.39], hitchrail: [0.07, 0.39, 0.07, 0.39],
    bootscraper: [0.12, 0.29, 0.12, 0.29], flowerbox: [0.1, 0.25, 0.1, 0.25],
    streetshrine: [0.11, 0.1, 0.11, 0.1], wellhouse: [0.13, 0.31, 0.13, 0.31],
    slates: [0.1, 0.12, 0.1, 0.12], toolrail: [0.1, 0.14, 0.1, 0.14],
    counter: [0.06, 0.1, 0.06, 0.1], pilgrimcot: [0.1, 0.13, 0.1, 0.08], reliquary: [0.1, 0.11, 0.1, 0.1],
    foldingscreen: [0.09, 0.18, 0.09, 0.18], audiencechair: [0.13, 0.18, 0.13, 0.18],
    emptybarge: [0.2, 0.13, 0.09, 0.13], ladenbarge: [0.2, 0.13, 0.09, 0.13],
    washingline: [0.08, 0.2, 0.08, 0.2], netrack: [0.08, 0.2, 0.08, 0.2],
    chair: [0.17, 0.16, 0.17, 0.16], armour: [0.1, 0.19, 0.1, 0.19],
    balance: [0.12, 0.16, 0.12, 0.16], spinningwheel: [0.1, 0.17, 0.1, 0.17], windlass: [0.24, 0.1, 0.1, 0.1],
    windowseat: [0.02, 0.04, 0.02, 0.08], dropcounter: [0.06, 0.02, 0.06, 0.11],
    settle: [0.14, 0.12, 0.14, 0.14], daybed: [0.1, 0.12, 0.16, 0.1], foldingbench: [0.14, 0.13, 0.14, 0.13],
    ewer: [0.16, 0.49, 0.16, 0.49], laver: [0.24, 0.24, 0.24, 0.24],
    bed: [0.175, 0.1, 0.175, 0.1],
    handrail: [0.04, 0.78, 0.04, 0.02],
    shelf: [0.1, 0.1, 0.1, 0.5], crate: [0.175, 0.175, 0.175, 0.175], rack: [0.1, 0.1, 0.1, 0.6],
    anvil: [0.1, 0.35, 0.1, 0.35], hearth: [0.1, 0.1, 0.1, 0.35], chest: [0.1, 0.225, 0.1, 0.225],
    fire: [0.1, 0.1, 0.1, 0.1], throne: [0.65, 0.1, 0.65, 0.325], rubble: [0.1, 0.1, 0.1, 0.1],
    bones: [0.1, 0.1, 0.1, 0.1], roots: [0.1, 0.1, 0.1, 0.1], spike: [0.15, 0.2, 0.15, 0.2],
    mushroom: [0.1, 0.1, 0.1, 0.1] };
  // Of what is round, how far it reaches from its middle, its plinth with it.
  private static readonly round: Partial<Record<StructureThing, number>> = { pillar: 0.38, statue: 0.38, barrel: 0.3,
    brazier: 0.28, stool: 0.19, urn: 0.23, plant: 0.3, cypress: 0.3, tree: 0.3, fir: 0.3, palm: 0.3,
    jar: 0.34, birdbath: 0.44, topiary: 0.39, waterbutt: 0.4, fishbasket: 0.41, capstan: 0.51,
    cedartub: 0.82, font: 0.37, sundial: 0.39, skep: 0.38, gem: 0.44, candlestand: 0.22, oillamp: 0.26, litlamp: 0.26 };
  static is(kind: StructureThing): boolean { return this.round[kind] !== undefined || kind === 'greatfire' || kind === 'basin'; }
  // What is not told of leaves a little all round it.
  private static readonly little = [0.1, 0.1, 0.1, 0.1] as const;
  static fontScale(w: number, h: number): number { return Math.min(w, h, 1.55); }
  static foot({ kind, at: [x, y, w, h], facing }: Pick<PlanFixture, 'kind' | 'at' | 'facing'>): Box {
    if (kind === 'candles') { return Candles.foot(x + w / 2, y + h / 2); }
    const r = kind === 'greatfire' || kind === 'basin' ? Math.min(w, h) / 2 - 0.1
      : kind === 'font' ? this.round.font! * this.fontScale(w, h) : this.round[kind];
    if (r) { return [x + w / 2 - r, y + h / 2 - r, r * 2, r * 2]; }
    // A seat is as wide on one square as on two.
    if (Traditions.of(kind) && !Traditions.portal(kind)) { return [x + 0.13, y + 0.13, w - 0.26, h - 0.26]; }
    const narrow = kind === 'throne' && (facing % 2 ? w : h) < 2 ? 0.5 : 0;
    const [left, back, right, front] = (this.apart[kind] ?? this.little).map((n, i) => i % 2 ? n : n - narrow);
    const [l, t, e, f] = [[back, left, front, right], [left, back, right, front], [front, left, back, right],
      [right, front, left, back]][facing]!;
    return [x + l!, y + t!, w - l! - e!, h - t! - f!];
  }
  // How far it is from a foot to its room's wall on a side: from the nearest point of it.
  private static gap(line: readonly Point[], [x, y, w, h]: Box, side: Side): number {
    // Told as if the side were the far end of a line: along it how far out, and across it the breadth of the foot.
    const at = side % 2 ? 0 : 1, out = side < 2 ? 1 : -1, ends = at ? [y, y + h] : [x, x + w];
    const middle = (at ? x + w / 2 : y + h / 2) * out, edge = middle + (at ? w : h) / 2;
    let least = Infinity;
    for (let i = 0, j = line.length - 1; i < line.length; j = i++) {
      const a = line[j]!, b = line[i]!, low = Math.min(a[at], b[at]), most = Math.max(a[at], b[at]);
      if (most <= ends[0]! || low >= ends[1]!) { continue; }
      for (const t of [Math.max(low, ends[0]!), Math.min(most, ends[1]!)]) {
        for (const k of a[at] === b[at] ? [a[1 - at]!, b[1 - at]!]
          : [a[1 - at]! + (b[1 - at]! - a[1 - at]!) * (t - a[at]) / (b[at] - a[at])]) {
          if (k * out > middle) { least = Math.min(least, k * out - edge); }
        }
      }
    }
    return least;
  }
  // How far it is from a foot to the nearest wall of its room; less than nothing where it is in it.
  static clear(line: readonly Point[], foot: Box): number {
    const [x, y, w, h] = foot;
    return PlanWalls.holds(line, x + w / 2, y + h / 2)
      ? Ground.sides.reduce((least, side) => Math.min(least, this.gap(line, foot, side)), Infinity) : -1;
  }
  // Whether a thing may stand so in its room: its whole foot on the floor and clear of every wall.
  static fits(line: readonly Point[], thing: Pick<PlanFixture, 'kind' | 'at' | 'facing'>): boolean {
    return thing.kind === 'web' || this.clear(line, this.foot(thing)) >= this.margin;
  }
  // Everything that stands or lies in the rooms, the farther back before the nearer.
  static of(plan: Pick<FloorPlan, 'fixtures'>): Solid[] {
    const parts = plan.fixtures.flatMap(f => Traditions.portal(f.kind)
      ? Traditions.posts(f.at).map(at => ({ ...f, at })) : f);
    return parts.map(f => ({ ...f, foot: this.foot(f), high: this.high[f.kind] ?? 0,
      ...this.is(f.kind) ? { round: true as const } : {} }))
      .sort((a, b) => a.foot[1] + a.foot[3] - b.foot[1] - b.foot[3]);
  }
}

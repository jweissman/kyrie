import { Draw } from './land/draw';
import type { Cover } from './land/land-cover';
import { Bearings } from '../rules/bearings';
import { Surveyors } from './surveyors';
import { KyrTemplates, type KyrSection } from './kyr-template';
import { RegionGeography } from './region-geography';
import { RegionKey } from './region-key';
import { RegionTracts } from './region-tracts';
import type { Region, Settlement } from './region-writer';

// A side of the first town's hex: which way it lies, by its name and as a step (east and south of the town), and what
// it is said to be, by the land that begins past it.
export interface BoundSide { cell: number; side: string; step: [number, number]; cover: Cover; lie: KyrSection }

// The edge of the first town's hex, come to on foot (the owner, 24 December: "You can manually walk to the edge of the
// hex -- this should take days and many rations -- but you can't cross without world map so all you've done is explore
// it"; DR-409, OR-11254): a few of its sides, each two days' walk from the open country about the town by a place to
// sleep on the way, and what is seen past each. What each is said to be is the author's (data/origins/reference.kyrt's
// bounds groups); this chooses the sides. They are the hex's own places, in no town (a camp is made there), so that
// going to one crosses nothing.
export class RegionBounds {
  // How many sides have a walk out to them: a hex's six, most of one land, were six rows alike and a month's walking.
  static readonly most = 3;
  static lines(region: Region, s: Settlement): string[] {
    const t = s.id, sides = this.sides(region, s);
    if (!sides.length) { return []; }
    const [x, y] = RegionGeography.spot(region, s.cell!), from = RegionTracts.id(s.cell!), town = s.name;
    const mapper = Surveyors.id(s), { name } = Surveyors.named(region, s);
    return [...this.written('bounds', { t, town, x: `${x}`, y: `${y}`, from }), ...sides.flatMap(at => {
      const b = `${t}_bounds_${at.side.replace('-', '_')}`, { lie } = at;
      const values = { t, town, b, side: at.side, from, mapper, name, ...this.spots(at), ...this.said(lie) };
      return [...this.written('bounds_side', values), ...KyrTemplates.declared(lie.lines, values, 'bounds lie')];
    })];
  }
  // Where a side's two places stand, a day's walk apart on the way it lies, the town's open country the middle of it.
  private static readonly day = 10;
  private static spots(at: BoundSide): Record<string, string> {
    const [hx, hy, ex, ey] = [1, 2].flatMap(days => at.step.map(d => `${Math.round((2 + d * days) * this.day)}`));
    return { hx: hx!, hy: hy!, ex: ex!, ey: ey! };
  }
  // The sides walked out to: those the land goes on past, in an order drawn by the country's seed, one of each land
  // before two of any, and no more of a land than its author has words for, so that no two are said alike.
  static sides(region: Region, s: Settlement): BoundSide[] {
    if (s.cell === undefined) { return []; }
    const land = RegionGeography.atlas(region).land, open = new Set(RegionTracts.cells(region)), out: BoundSide[] = [];
    const about = RegionTracts.neighbours(s.cell, land.width, land.height).filter(c => open.has(c));
    const all = Draw.ranked(`${RegionKey.of(region)}:${s.id}:bounds`, about)
      .map(cell => ({ cell, ...this.toward(s.cell!, cell, land.width), cover: land.cover[cell]! }));
    for (const at of [...all.filter((a, i) => all.findIndex(b => b.cover === a.cover) === i), ...all]) {
      const lie = this.lies(at.cover).find(l => !out.some(o => o.lie === l));
      if (lie && out.length < this.most && !out.some(o => o.cell === at.cell)) { out.push({ ...at, lie }); }
    }
    return out;
  }
  // The author's words for the land a side goes out to, or for the nearest to it (kin), else the open grass's.
  static readonly kin: Record<string, string> = { peak: 'fell' };
  private static lies(cover: string): KyrSection[] {
    const lies = Surveyors.template.sections.filter(x => x.group === 'bounds_lie');
    return [cover, this.kin[cover], 'meadow'].map(c => lies.filter(x => x.option === c)).find(x => x.length) ?? [];
  }
  // What a section says of itself (">> half: the empty lodge").
  private static said(section: KyrSection): Record<string, string> {
    return Object.fromEntries(section.said.filter(l => l.includes(': '))
      .map(l => [l.slice(0, l.indexOf(':')), l.slice(l.indexOf(':') + 1).trim()]));
  }
  // Which way one hex lies from the next, hex middle to hex middle, as the ways across the country are told (Headings).
  private static toward(from: number, to: number, W: number): Pick<BoundSide, 'side' | 'step'> {
    const [a, b] = [this.middle(from, W), this.middle(to, W)], step: [number, number] = [b[0] - a[0], b[1] - a[1]];
    return { side: Bearings.of(...step), step };
  }
  private static middle(cell: number, W: number): [number, number] {
    const row = Math.floor(cell / W);
    return [cell % W + (row % 2) * 0.5, row * 0.866];
  }
  private static written(group: string, values: Record<string, string>): string[] {
    return KyrTemplates.declared(Surveyors.section(group), values, 'bounds');
  }
}

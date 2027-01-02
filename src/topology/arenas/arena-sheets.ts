import { Fires, LooseThings, PlanChecks, PlanRelief, PlanStops, PlanWalked, PointedAt, Reach, Runs, StructurePlan,
  StructureWalked, type FloorPlan, type Picture, type Point } from 'kyr-cartographer';
import type { Arena, ArenaSheet, Laid, Spawn } from './arena-types';

// Where a body fits, and how far it goes to each such place from the start.
interface Reached { reach: Reach; far: Int32Array }

// An arena as it is played in and painted: its grids and measures, found with nothing drawn; what is wrong with it as a
// place to fight; and its painting, all at once or a part at a time.
export class ArenaSheets {
  // So many points to a square, and it is looked at from close by.
  private static readonly near = 30;
  // The floor of the arena last asked of is laid once for it: for how it is played in, and for what is wrong with it.
  private static last?: Pick<Arena, 'record'> & { plan: FloorPlan };
  static plan({ record }: Pick<Arena, 'record'>): FloorPlan {
    const last = this.last?.record === record ? this.last : { record, plan: StructurePlan.of(record) };
    this.last = last;
    return last.plan;
  }
  static laid({ record, ...arena }: Arena): Laid { return { ...arena, plan: this.plan({ record }) }; }
  static of(arena: Arena): ArenaSheet { return this.sheet(this.laid(arena)); }
  static sheet({ plan, start, stops, spawns, ...arena }: Laid): ArenaSheet {
    const { floor, loose, gems } = LooseThings.apart(plan);
    const grid = this.stops({ stops }, { ...floor, fixtures: [...floor.fixtures, ...gems] });
    const { fine } = grid, step = Runs.of(grid.step), bolt = Runs.of(grid.bolt), { width: wide, height: tall } = plan;
    // Whoever is so broad comes in there with everything in its place.
    const { reach: two, far } = this.broad({ plan, start, stops });
    // Of a place made of solids nothing is named that cannot be used, and nothing that stands in one can be as yet.
    return { ...arena, start: { at: start }, wide, tall, fine, step, bolt,
      fires: Fires.of(floor),
      spawns: spawns.map((s): Spawn => ({ ...s, ...far[two.point(s.at)]! >= 0 && { wide: true },
        ...this.stair(plan, s.id) })), loose,
      pointed: PointedAt.all(plan).filter(p => p.what !== 'thing' || !arena.storeyed?.solids), box: PlanRelief.box(plan) };
  }
  private static stair({ leaving }: FloorPlan, id: string): Pick<Spawn, 'up' | 'steps'> {
    const l = leaving.find(one => one.id === id);
    return { ...l?.goes === 'up' && { up: true }, ...l?.inside && l.mouth && l.goes !== 'out' && { steps: { at: l.at,
      side: l.side } } };
  }
  // Where a body of two squares fits with everything in its place, and how far it goes to each: of the arena last asked
  // of, so that it is found once for how that is played in and for what is wrong with it.
  private static broad({ plan, start, stops }: Pick<Laid, 'plan' | 'start' | 'stops'>): Reached {
    const { had } = this;
    if (had?.plan === plan && had.stops === stops && had.start === start) { return had; }
    const reach = new Reach(this.stops({ stops }, plan), 2), far = reach.from(start);
    const found = { plan, start, stops, reach, far };
    this.had = found;
    return found;
  }
  private static narrow(stops: PlanStops, start: Point): Reached {
    const reach = new Reach(stops, 1);
    return { reach, far: reach.from(start) };
  }
  private static had?: Pick<Laid, 'plan' | 'start' | 'stops'> & Reached;
  private static stops({ stops }: { stops?: Arena['stops'] | undefined }, plan: FloorPlan): PlanStops {
    return PlanStops.of(plan, stops ? { stops } : {});
  }
  // In words; nothing where it can be fought in: every way of it true, nowhere on it that a body of one square or of
  // two fits in and cannot come to from the start, and foes from every side of it.
  static wrong(arena: Arena): string[] {
    const plan = this.plan(arena), stops = this.stops(arena, plan), { start, spawns, record } = arena;
    const wrong = [...StructureWalked.wrong(record), ...PlanChecks.wrong(plan), ...PlanWalked.wrong(plan)];
    for (const across of [1, 2]) {
      const { reach, far } = across > 1 ? this.broad({ plan, start, stops: arena.stops }) : this.narrow(stops, start);
      const fits = reach.fits.slice();
      // No foe of two squares is looked for behind a door that is too narrow for it.
      if (across > 1) { this.close(plan, fits, stops); }
      const lost = Reach.lost(fits, far);
      if (lost) {
        const at = fits.findIndex((fit, s) => fit === 1 && far[s] === -1), { wide, fine } = stops;
        wrong.push(`A body of ${across} cannot come to ${lost} points where it would stand, as at ${
          Math.floor(at % wide / fine)} ${Math.floor(at / wide / fine)}`);
      }
      const come = spawns.filter(s => far[reach.point(s.at)]! >= 0).length;
      if (come < (across === 1 ? spawns.length : spawns.length / 2)) {
        wrong.push(`A body of ${across} comes in at ${come} of ${spawns.length} ways`);
      }
    }
    if (spawns.length < 8) { wrong.push(`Foes have only ${spawns.length} ways in`); }
    if (new Set(spawns.map(s => s.facing)).size < 4) { wrong.push('Foes do not come from every side'); }
    return wrong;
  }
  // Takes from where a body of two squares fits every room that has no way to it so broad.
  private static close({ rooms, ways, width }: FloorPlan, fits: Uint8Array, { wide, fine }: PlanStops): void {
    for (const { id, squares } of rooms) {
      const own = ways.filter(w => w.a === id || w.b === id);
      if (!own.length || own.some(({ mouth = [] }) => mouth.every(leg => this.across(leg) >= 2))) { continue; }
      for (const s of squares) {
        for (let j = 0; j < fine; j++) {
          const from = (Math.floor(s / width) * fine + j) * wide + s % width * fine;
          fits.fill(0, from, from + fine);
        }
      }
    }
  }
  // How broad a stretch of a way is, which is the less of how far it goes along and down.
  private static across(leg: readonly Point[]): number {
    const [xs, ys] = [0, 1].map(i => leg.map(p => p[i]!).sort((a, b) => a - b)) as [number[], number[]];
    return Math.min(xs.at(-1)! - xs[0]!, ys.at(-1)! - ys[0]!);
  }
  // unit: how many points to a square. part: so much of it, in whole squares of the plan.
  static picture(arena: Arena, unit: number, part?: Picture['box']): Picture {
    return this.painted(this.plan(arena), unit, part);
  }
  static painted(plan: FloorPlan, unit: number, part?: Picture['box']): Picture {
    return this.relief(plan, unit, { ...part && { part } }).picture();
  }
  // cold: with no light nor flame of its fires, which are drawn as they burn by whoever shows it.
  static relief(plan: FloorPlan, unit: number, asked: { part?: Picture['box']; cold?: boolean } = {}): PlanRelief {
    return new PlanRelief(plan, unit, { ...asked, close: unit >= this.near });
  }
}

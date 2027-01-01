import { Fires, LooseThings, PlanChecks, PlanRelief, PlanStops, PlanWalked, PointedAt, Reach, Runs, StructurePlan,
  StructureWalked, type FloorPlan, type Picture } from 'kyr-cartographer';
import type { Arena, ArenaSheet, Laid, Spawn } from './arena-types';

// An arena as it is played in and painted: its grids and measures, found with nothing drawn; what is wrong with it as a
// place to fight; and its painting, all at once or a part at a time.
export class ArenaSheets {
  // So many points to a square, and it is looked at from close by.
  private static readonly near = 30;
  static plan({ record }: Arena): FloorPlan { return StructurePlan.of(record); }
  static laid({ record, ...arena }: Arena): Laid { return { ...arena, plan: StructurePlan.of(record) }; }
  static of(arena: Arena): ArenaSheet { return this.sheet(this.laid(arena)); }
  static sheet({ plan, start, stops, spawns, ...arena }: Laid): ArenaSheet {
    const { floor, loose, gems } = LooseThings.apart(plan);
    const grid = this.stops({ stops }, { ...floor, fixtures: [...floor.fixtures, ...gems] });
    const { fine } = grid, step = Runs.of(grid.step), bolt = Runs.of(grid.bolt), { width: wide, height: tall } = plan;
    // Whoever is so broad comes in there with everything in its place.
    const moved = plan.fixtures.filter(f => LooseThings.made[f.kind]);
    const two = new Reach(grid.stand({ fixtures: moved }), 2), far = two.from(start);
    return { ...arena, start: { at: start }, wide, tall, fine, step, bolt,
      fires: Fires.of(floor),
      spawns: spawns.map((s): Spawn => ({ ...s, ...far[two.point(s.at)]! >= 0 && { wide: true } })), loose,
      pointed: PointedAt.all(plan), box: PlanRelief.box(plan) };
  }
  private static stops({ stops }: { stops?: Arena['stops'] | undefined }, plan: FloorPlan): PlanStops {
    return PlanStops.of(plan, stops ? { stops } : {});
  }
  // In words; nothing where it can be fought in: every way of it true, nowhere on it that a body of one square or of
  // two fits in and cannot come to from the start, and foes from every side of it.
  static wrong(arena: Arena): string[] {
    const plan = this.plan(arena), stops = this.stops(arena, plan), { start, spawns, record } = arena;
    const wrong = [...StructureWalked.wrong(record), ...PlanChecks.wrong(plan), ...PlanWalked.wrong(plan)];
    for (const across of [1, 2]) {
      const reach = new Reach(stops, across), far = reach.from(start), lost = Reach.lost(reach.fits, far);
      if (lost) {
        const at = reach.fits.findIndex((fit, s) => fit === 1 && far[s] === -1), { wide, fine } = stops;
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

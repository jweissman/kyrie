import { PlanChecks, PlanRelief, PlanStops, PlanWalked, Reach, Runs, StructurePlan, StructureWalked, type FloorPlan,
  type Picture } from 'kyr-cartographer';
import type { Arena, ArenaSheet, Spawn } from './arena-types';

// An arena as it is played in and painted: its grids and measures, found with nothing drawn; what is wrong with it as a
// place to fight; and its painting, all at once or a part at a time.
export class ArenaSheets {
  // So many points to a square, and it is looked at from close by.
  private static readonly near = 30;
  static plan({ record }: Arena): FloorPlan { return StructurePlan.of(record); }
  static of(arena: Arena): ArenaSheet {
    const plan = this.plan(arena), { record, start, key, kind, name, asks } = arena;
    const stops = this.stops(arena, plan), { step, bolt, fine } = stops;
    const two = new Reach(stops, 2), far = two.from(start), [wide, tall] = record.size;
    const spawns = arena.spawns.map(({ at, facing }): Spawn =>
      ({ at, facing, ...far[two.point(at)]! >= 0 && { wide: true } }));
    return { key, kind, name, asks, spawns, start: { at: start }, wide, tall, fine, step: Runs.of(step),
      bolt: Runs.of(bolt), box: PlanRelief.box(plan) };
  }
  private static stops({ stops }: Arena, plan: FloorPlan): PlanStops {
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
      if (come < (across === 1 ? spawns.length : spawns.length / 2)) { wrong.push(`A body of ${across} comes in at ${come} of ${spawns.length} ways`); }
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
    return new PlanRelief(plan, unit, { ...part && { part }, close: unit >= this.near }).picture();
  }
}

import { Chance } from './chance';
import { FloorLaying } from './floor-laying';
import type { FloorPlan, PlanAsked } from './plan-types';
import type { UseBook } from './use-book';

// A floor laid out: rooms, then the corridors between them, the doors and the stairs, and at last what stands and lies
// about. Whatever is asked for the same is laid the same. book: what each room is by its use, the asker's own.
export class FloorPlanner {
  // How much rock is left between two rooms: so much, and more where a corridor cannot be had without going over
  // another, or lying hard against it.
  static readonly between = [3, 4, 5, 6] as const;
  static plan(whole: PlanAsked, book: UseBook): FloorPlan {
    this.checked(whole);
    if (!whole.places.length) {
      return { width: 1, height: 1, made: whole.made, from: [0, 0], rooms: [], ways: [], doors: [], leaving: [],
        fixtures: [], floor: [''] };
    }
    const asked = this.timed(whole), laying = this.best(asked, book, new Chance(asked.seed));
    const times = [...asked.places, ...asked.ways, ...asked.leaving].map(x => x.later ?? 0);
    laying.finish(0);
    for (const later of [...new Set(times)].filter(n => n > 0).sort((a, b) => a - b)) { laying.add(later); }
    return laying.plan();
  }
  private static checked({ places, ways, leaving }: PlanAsked): void {
    const ids = new Set(places.map(p => p.id)), cells = new Set(places.map(p => p.at.join()));
    if (ids.size < places.length) { throw new Error('Two places of a plan have one name'); }
    if (cells.size < places.length) { throw new Error('Two places of a plan have one cell'); }
    const lost = [...ways.flatMap(w => [w.a, w.b]), ...leaving.map(l => l.from)].find(id => !ids.has(id));
    if (lost !== undefined) { throw new Error(`A way of a plan goes to ${lost}, which is not on it`); }
    if (ways.some(w => w.a === w.b)) { throw new Error('A way of a plan goes from a place to itself'); }
    if (places[0]?.later) { throw new Error(`A plan is come in by ${places[0].id}, which is there only later`); }
  }
  // No way is there sooner than the rooms it goes between.
  private static timed(asked: PlanAsked): PlanAsked {
    const by = new Map(asked.places.map(p => [p.id, p.later ?? 0]));
    return { ...asked,
      ways: asked.ways.map(w => ({ ...w, later: Math.max(w.later ?? 0, by.get(w.a)!, by.get(w.b)!) })),
      leaving: asked.leaving.map(l => ({ ...l, later: Math.max(l.later ?? 0, by.get(l.from)!) })) };
  }
  // By the first rooms and their corridors alone, so that nothing that comes later sets them farther apart.
  private static best(asked: PlanAsked, book: UseBook, chance: Chance): FloorLaying {
    let best: FloorLaying | undefined;
    for (const between of this.between) {
      const laying = new FloorLaying(asked, book, chance, between);
      if (!best || laying.amiss < best.amiss) { best = laying; }
      if (!laying.amiss) { break; }
    }
    return best!;
  }
}

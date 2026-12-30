import { describe, expect, it } from 'bun:test';
import { PlanChecks, PlanKept } from 'kyr-cartographer';
import type { Module } from 'kyr-lang';
import { FloorSheets, type FloorSheet } from '../src/presentation/floor-sheet';
import type { Chart } from '../src/presentation/screen-types';
import { ModuleGraph } from '../src/topology/module-graph';
import type { GraphWay } from '../src/topology/place-graph';
import { WrittenFloors } from './support/written-floors';

// A floor walked room by room, its sheet laid at each step (OR-13872): the plan has the rooms come to and no other, and
// every step's is the one before with something added, whatever was hidden being found after all the rest.
class Walk {
  private readonly ways: GraphWay[];
  readonly been = new Set<string>();
  readonly found = new Set<string>();
  constructor(private readonly module: Module) { this.ways = ModuleGraph.of(module, '').ways; }
  // The ways from where they have been, but those not found yet.
  known(): GraphWay[] {
    return this.ways.filter(w => (this.been.has(w.a) || this.been.has(w.b)) && (w.opens !== 'found' || this.found.has(w.id)));
  }
  chart(here: string): Chart {
    const places = new Set([...this.been, ...this.known().flatMap(w => [w.a, w.b])]);
    return { places: [...places].map(id => ({ id, name: id, x: 0, y: 0, visited: this.been.has(id), here: id === here, area: '' })),
      edges: this.known().map(w => ({ id: w.id, name: w.id, from: w.a, to: w.b, status: 'open', oneWay: false, explored: false })) };
  }
  sheet(here: string): FloorSheet {
    this.been.add(here);
    return FloorSheets.of(this.module, this.chart(here), id => WrittenFloors.of(this.module, id))!;
  }
  // The next room of the floor a known way leads to; or, where there is none, what was hidden from here is found.
  next(rooms: ReadonlySet<string>): string | undefined {
    const on = this.known().flatMap(w => [w.a, w.b]).find(id => rooms.has(id) && !this.been.has(id));
    const hidden = this.ways.filter(w => w.opens === 'found' && !this.found.has(w.id) && (this.been.has(w.a) || this.been.has(w.b)));
    if (on !== undefined || !hidden.length) { return on; }
    for (const w of hidden) { this.found.add(w.id); }
    return this.next(rooms) ?? [...this.been].at(-1);
  }
}

describe('a floor as the company knows it', () => {
  it('has on it what they have come to and no more, and nothing on it moves as they find more', () => {
    const wrong: string[] = [];
    let floors = 0, steps = 0;
    for (const [name, module] of WrittenFloors.modules()) {
      const by = new Map<string, Set<string>>();
      for (const e of module.entities) {
        const of = e.space?.kind === 'room' && e.space.shelter === 'underground' && WrittenFloors.of(module, e.id)?.id;
        if (of) { by.set(of, (by.get(of) ?? new Set()).add(e.id)); }
      }
      for (const [floor, rooms] of by) {
        const walk = new Walk(module);
        let here: string | undefined = [...rooms][0], was: FloorSheet | undefined;
        for (; here !== undefined; here = walk.next(rooms), steps++) {
          const now = walk.sheet(here), known = new Set(Object.keys(now.names));
          wrong.push(...[...was ? PlanKept.moved(was.plan, now.plan) : [], ...now.plan.ways.some(w => w.open !== undefined) ? [] : PlanChecks.wrong(now.plan)].map(w => `${name}/${floor}: ${w}`));
          expect(new Set(now.plan.rooms.map(r => r.id))).toEqual(new Set([...walk.been].filter(id => rooms.has(id))));
          expect(now.plan.ways.flatMap(w => [w.a, w.b]).filter(id => !known.has(id))).toEqual([]);
          was = now;
        }
        floors++;
      }
    }
    expect(wrong).toEqual([]);
    expect([floors > 60, steps > 200]).toEqual([true, true]);
  });
});

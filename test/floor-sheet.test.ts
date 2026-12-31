import { describe, expect, it } from 'bun:test';
import { PlanChecks, PlanKept } from 'kyr-cartographer';
import type { FloorSheet } from '../src/presentation/floor-sheet';
import { FloorWalk } from './support/floor-walk';
import { WrittenFloors } from './support/written-floors';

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
        const walk = new FloorWalk(module);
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

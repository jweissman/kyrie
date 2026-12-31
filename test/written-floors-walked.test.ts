import { expect, it } from 'bun:test';
import { PlanWalked } from 'kyr-cartographer';
import { FloorPlans } from '../src/topology/floor-plans';
import { WrittenFloors } from './support/written-floors';

// Every floor an author wrote by hand, walked as it is painted (DR-668): none shows a way there is not.
it('every floor written by hand is walked by its ways and by nothing else', () => {
  const floors = WrittenFloors.all();
  expect(floors.length).toBeGreaterThan(500);
  expect(floors.flatMap(({ name, graph, floor, cells }) => PlanWalked.wrong(FloorPlans.of(graph,
    { seed: name, floor, cells })).map(w => `${name}: ${w}`))).toEqual([]);
}, 30_000);

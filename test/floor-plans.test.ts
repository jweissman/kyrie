import { describe, expect, it } from 'bun:test';
import { PlanChecks, type FloorPlan } from 'kyr-cartographer';
import { FloorPlans } from '../src/topology/floor-plans';
import type { PlaceGraph } from '../src/topology/place-graph';
import { PlaceTemplates } from '../src/topology/place-templates';
import type { Cell } from '../src/topology/plan-layout';
import { WrittenFloors } from './support/written-floors';

// A floor laid out flat (OR-13870, DR-632): of every floor a template draws and every one written by hand, each way is
// a corridor that can be walked from room to room, no two rooms touch, and none is gone through on the way to another
// (PlanChecks says which does not hold, and where).
const T = { __no_id: true };
const tables = { wings: { groups: { deep: ['cell', 'chapel', 'court', 'cloister'], last: ['cell', 'chapel'] } } };
const sides = { '>_sides': '=mapGenList(wing, [#left, #left], \'left\')' };
const templates = {
  cell: { ...T, shape: '=place(\'recess\')' },
  chapel: { ...T, shape: '=behind(\'hidden\', place(\'recess\'), place(\'chapel\'))' },
  wing: { ...T, '>_kind': '=lookup(wings, #left > 0 ? \'deep\' : \'last\')', '>_one': '=gen(#_kind, {left: #left - 1})',
    '>shape': '=#_one.shape' },
  court: { ...T, ...sides, '>shape': '=split(place(\'court\'), [#_sides[0].shape, #_sides[1].shape], place(\'hall\'))' },
  cloister: { ...T, ...sides, '>shape': '=hub(place(\'cloister\'), #_sides[0].shape, #_sides[1].shape)' },
  floor: { ...T, _wing: '=gen(wing, {left: 2})', plain: '=path(place(\'stair\'), place(\'leader\'), place(\'cache\'))',
    shape: '=rooms(4, 9, kept(\'cache\', past(\'leader\', path(place(\'stair\'), at(\'wing\', #_wing.shape),'
      + ' behind(\'hidden\', place(\'leader\'), place(\'cache\'))))))' },
};
const chests = (plan: FloorPlan) => plan.fixtures.filter(f => f.kind === 'chest').map(f => f.of);
const far = (graph: PlaceGraph, cells: ReadonlyMap<string, Cell>) => graph.ways.filter(w => {
  const [p, q] = [cells.get(w.a), cells.get(w.b)];
  return p && q && Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) > 1;
});

describe('a floor of a dungeon laid out flat', () => {
  it('is rooms and corridors that can be walked, for each of two hundred drawn', () => {
    const drawn = new PlaceTemplates(tables, templates), made = ['built', 'cut', 'cave'] as const;
    for (let n = 0; n < 200; n++) {
      const { graph, cells } = drawn.draw(`floor:${n}`, 'floor'), floor = graph.places.map(p => p.id);
      const plan = FloorPlans.of(graph, { seed: `floor:${n}`, floor, cells, made: made[n % 3] });
      expect([n, PlanChecks.wrong(plan), plan.rooms.length, plan.ways.length])
        .toEqual([n, [], graph.places.length, graph.ways.length]);
      // A chest stands where there is a cache, and nowhere else.
      expect(chests(plan)).toEqual(graph.places.filter(p => p.role === 'cache').map(p => p.id));
    }
  });
  it('is so of every floor written by hand, its ways between rooms that are not neighbours led round the others', () => {
    const floors = WrittenFloors.all();
    expect(floors.filter(f => f.floor.length > 1).length).toBeGreaterThan(150);
    expect(floors.filter(f => far(f.graph, f.cells).length).length).toBeGreaterThan(5);
    const wrong = floors.flatMap(({ name, graph, floor, cells }) => PlanChecks.wrong(FloorPlans.of(graph,
      { seed: name, floor, cells })).map(w => `${name}: ${w}`));
    expect(wrong).toEqual([]);
  });
  it('begins where it is come in, has each door by its kind, and keeps apart the parts found later', () => {
    const graph: PlaceGraph = { entry: 'foot', places: [{ id: 'hall', depth: 1, role: 'hall' },
      { id: 'vault', depth: 1, role: 'cache' }, { id: 'foot', depth: 1, role: 'stair' }, { id: 'over', depth: 0 },
      { id: 'under', depth: 2 }], ways: [{ id: 'up', a: 'over', b: 'foot', kind: 'stair', minutes: 1 },
      { id: 'in', a: 'foot', b: 'hall', kind: 'door', minutes: 1 },
      { id: 'secret', a: 'hall', b: 'vault', kind: 'door', minutes: 1, opens: 'found' },
      { id: 'on', a: 'hall', b: 'under', kind: 'ladder', minutes: 1 }] };
    const asked = { seed: 'deep:1', floor: ['foot', 'hall', 'vault'] }, plan = FloorPlans.of(graph, asked);
    expect(PlanChecks.wrong(plan)).toEqual([]);
    expect(Object.fromEntries(plan.rooms.map(r => [r.id, r.use]))).toEqual({ foot: 'stair', hall: 'hall', vault: 'cache' });
    const { places, ways } = FloorPlans.asked(graph, asked);
    expect([places[0]!.id, places.filter(p => p.later).map(p => p.id), ways.filter(w => w.later).map(w => w.id)])
      .toEqual(['foot', ['vault'], ['secret']]);
    expect(plan.doors.map(d => [d.way, d.kind, d.shut])).toEqual([['in', 'door', undefined], ['secret', 'door', 'hidden']]);
    expect(plan.leaving.map(l => [l.id, l.room, l.goes, l.by])).toEqual([['up', 'foot', 'up', 'stair'],
      ['on', 'hall', 'down', 'ladder']]);
    expect(chests(plan)).toEqual(['vault']);
    expect(FloorPlans.of(graph, asked)).toEqual(plan);
  });
});

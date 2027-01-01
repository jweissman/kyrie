import { describe, expect, it } from 'bun:test';
import { PlanWalked } from 'kyr-cartographer';
import { FloorPlans } from '../src/topology/floor-plans';
import { PlanLayout } from '../src/topology/plan-layout';
import { WrittenFloors } from './support/written-floors';

const floors = WrittenFloors.all();

// Every floor an author wrote by hand, walked as it is painted (DR-668): none shows a way there is not.
it('every floor written by hand is walked by its ways and by nothing else', () => {
  expect(floors.length).toBeGreaterThan(500);
  expect(floors.flatMap(({ name, graph, floor, cells }) => PlanWalked.wrong(FloorPlans.of(graph,
    { seed: name, floor, cells })).map(w => `${name}: ${w}`))).toEqual([]);
}, 30_000);

// Every room an author wrote is one that a player can come to. Of 595 floors some are in two parts as they are drawn,
// with no door of them shut: a part come to by another floor's stair, or behind a hidden way, which the plan keeps
// (OR-14174). By its floor's ways, hidden or not, or by those of the site about it, each room is joined to the rest;
// the few that no way is written to are told here, each with how anybody comes there, or why nobody does.
describe('the rooms of the floors written by hand', () => {
  const apart = new Map([
    ['situations/brood-hollow/hollow', 'its rooms are bound to those of the site it is set in, whose ways they have'],
    ['goings-on/theemptyseat/guild_house', 'its door is on the square of the town it is set in'],
    ['adventures/house-that-grows/annex', 'whoever is put away in the drawer is in it'],
    ['adventures/house-that-grows/decks', 'the dream is dreamt'],
    ['adventures/the-long-man/inside', 'what is made of the clay is kept in the core till it stands up'],
    ['adventures/gosses-company/bear_garden', 'the keeper sleeps over the kennels, and his dogs are let out of them'],
  ]);
  it('are each joined to the rest by a way, but for those told here', () => {
    const cut = floors.filter(({ graph, floor }) => {
      const parts = PlanLayout.parts(graph.places.map(p => p.id), graph.ways);
      return !parts.some(part => floor.every(room => part.includes(room)));
    });
    expect(cut.map(f => f.name).sort()).toEqual([...apart.keys()].sort());
  });
});

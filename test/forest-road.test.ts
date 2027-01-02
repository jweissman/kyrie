import { describe, expect, it } from 'bun:test';
import { GroundHeights, LooseThings, PlanStops, Reach } from 'kyr-cartographer';
import { ArenaBook } from '../scripts/arenas/arena-book';
import { ArenaLinks } from '../src/topology/arenas/arena-links';
import { ForestGround } from '../src/topology/road/forest-ground';
import { ForestPlan } from '../src/topology/road/forest-plan';
import { ForestRoad } from '../src/topology/road/forest-road';
import { ForestDays } from '../web/solids/forest-days';
import { ForestLie } from '../web/solids/forest-lie';

const laid = ForestRoad.laid('one'), heights = new GroundHeights(laid.storeyed!.ground!), [wide,
  tall] = ForestPlan.size;
const reach = new Reach(PlanStops.of(LooseThings.apart(laid.plan).floor), 0.84);

// The middles of the squares that are come to from the village's end.
function walked(): (readonly [number, number])[] {
  const far = reach.from(laid.start), out: (readonly [number, number])[] = [];
  for (let y = 0; y < tall; y++) {
    for (let x = 0; x < wide; x++) { if (far[reach.point([x + 0.5, y + 0.5])]! >= 0) { out.push([x + 0.5, y + 0.5]); } }
  }
  return out;
}

describe('the road through the forest (DR-757, OR-14429)', () => {
  const all = walked();
  it('is walked from the village to the city, by the bridge and by the old road, and up on the banks', () => {
    const on = new Set(all.map(([x, y]) => `${Math.floor(x)},${Math.floor(y)}`));
    for (const at of [[417, 35], [228, 27], [224, 54], [136, 26], [168, 48], [320, 25]]) { expect([at,
      on.has(at.join())]).toEqual([at, true]); }
    for (const { at: [x, y] } of laid.spawns) { expect(on.has(`${Math.floor(x)},${Math.floor(y)}`)).toBe(true); }
  });
  it('rises and falls by more than six squares', () => {
    const ups = all.map(at => heights.at(at));
    expect(ups.reduce((a, b) => Math.max(a, b)) - ups.reduce((a, b) => Math.min(a, b))).toBeGreaterThan(6);
  });
  // At the corners of its squares, between which both go straight; but on the bridge, whose paving is a solid, and on
  // the stones of the ford.
  it('is drawn where it is walked: nobody floats over it or sinks in it', () => {
    const off = all.map(([x, y]) => [x - 0.5, y - 0.5] as const).filter(([x, y]) => !ForestGround.decked(x, y,
      1) && ForestLie.one.high(x, y) > ForestGround.water + 0.5 && Math.hypot(x - 224, y - 54) > 7
      && Math.abs(heights.at([x, y]) - ForestLie.one.high(x, y)) > 0.02);
    expect(off).toEqual([]);
  });
  it('has the sun go over from the east to the west along it', () => {
    const easts = ForestDays.all.map(({ lamp }) => lamp[0]);
    expect(easts).toEqual([...easts].sort((a, b) => b - a));
    expect(ForestPlan.countries.map(c => c.day)).toEqual(ForestPlan.countries.map(c => c.day).sort((a, b) => a - b));
  });
  it('begins where the village\'s east road ends, and that begins where it ends', () => {
    expect([ArenaLinks.to('wending-cross', 'east_road'), ArenaLinks.to('forest-road', 'to_the_village')]).toEqual([
      { arena: 'forest-road', way: 'to_the_village' }, { arena: 'wending-cross', way: 'east_road' }]);
  });
  // A body comes no nearer the edge of a floor than its own width.
  it('lets whoever walks up to it out at each of its ends, and out of the village by the east road', () => {
    for (const [kind, ways] of [['forest-road', ['to_the_village', 'to_the_city']], ['wending-cross', ['east_road']],
      ['palace-court', ['to_fortress', 'house_front']],
      ['gatehouse', ['road_to_the_city', 'way_to_the_hall']]] as const) {
      const { spawns, plan, start } = ArenaBook.all.laid(kind, 'one');
      const ground = new Reach(PlanStops.of(LooseThings.apart(plan).floor), 0.84);
      const far = ground.from(start);
      for (const id of ways) {
        const { through, facing } = spawns.find(w => w.id === id)!, [x, y, w, h] = through!;
        const stands: number[] = [];
        for (let a = x; a <= x + w; a += 0.1) {
          for (let b = y; b <= y + h; b += 0.1) {
            const on = [x + w - a, y + h - b, a - x, b - y][facing]! / [w, h, w, h][facing]!;
            if (far[ground.point([a, b])]! >= 0) { stands.push(on); }
          }
        }
        expect([kind, id, stands.some(part => part > 0.55)]).toEqual([kind, id, true]);
      }
    }
  });
});

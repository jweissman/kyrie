import { describe, expect, it } from 'bun:test';
import { ModuleParser, type Module } from 'kyr-lang';
import type { Declared } from '../src/installed-by';
import { PlanPlaces } from '../src/topology/plan-places';

// The plan of a town is its own places', and what another installation sets in it is laid about them (PlanPlaces,
// OR-7850): each story taken up had had the town laid out again round it, and most of its places moved.
class Town {
  static of(guests: string): Module {
    const own = ['road', 'green', 'inn', 'shop', 'mill'], place = (id: string) => `Place ${id} "the ${id}" is room.`;
    const module = ModuleParser.parse(`Module t "T" { ${own.map(place).join(' ')}
      Passage in "a road" is path between road and green. Passage a "a lane" is path between green and inn.
      Passage b "a lane" is path between green and shop. Passage c "a lane" is path between shop and mill.
      ${guests} Goal false. }`);
    for (const e of module.entities) { (e as Declared).installation = own.includes(e.id) ? 'region' : 'fair'; }
    return module;
  }
  static plan(module: Module) {
    const rooms = module.entities.filter(e => e.space?.kind === 'room' && e.id !== 'road');
    return PlanPlaces.of(module, 'spec', () => new Map(rooms.map(e => [e.id, e.id])));
  }
}
describe('a town\'s plan', () => {
  it('is drawn the same whatever a going-on sets in it, those places about its own', () => {
    const own = Town.plan(Town.of('')), fair = Town.plan(Town.of(`Place booth "a booth" is room.
      Place tent "a tent" is room. Passage d "a gap" is path between green and booth.
      Passage e "a gap" is path between booth and tent.`));
    expect([...fair].filter(([id]) => own.has(id)).sort()).toEqual([...own].sort());
    expect(new Set([...fair.values()].map(String)).size).toBe(6);
  });
});

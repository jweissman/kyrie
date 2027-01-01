import { describe, expect, it } from 'bun:test';
import { StoreysTold } from '../scripts/storeys-counted';
import { GroveCorner } from '../src/topology/city/grove-corner';
import { StoreysCounted } from '../src/topology/city/storeys-counted';

// Five things of every place with more than one storey, counted from its plan (DR-738, OR-14372).
describe('the storeys of a place', () => {
  const grove = GroveCorner.kinds.map(kind => GroveCorner.laid('one', kind));
  it('are each a place of its own, joined in a loop, in every place but those that are named', () => {
    expect(StoreysTold.wrong()).toEqual({ fresh: [], mended: [] });
  });
  it('are found wrong where one way up is taken from a place that has two', () => {
    const less = grove.map(one => ({ ...one, storeyed: { ...one.storeyed!,
      stairs: one.storeyed!.stairs!.filter(s => s.id !== 'hollow_stair') } }));
    const rules = new StoreysCounted(less).faults().filter(f => f.rule !== 1).map(f => `${f.layer} ${f.rule}`);
    expect(rules).toEqual(['grove-corner 2', 'grove-corner 3']);
  });
  it('have each a thing and a body that no other of them has', () => {
    const own = grove.map((one, i) => ({ ...one, own: { thing: `thing ${i}`, who: 'a heron' } }));
    expect(new StoreysCounted(own).faults().map(f => f.why)).toEqual(grove.map(() => 'a heron is on another too'));
  });
});

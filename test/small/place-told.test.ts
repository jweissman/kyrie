import { expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Runner } from '../../src/cli/runner';

// Four places of the Walk were stood in and nothing was told of them: a camp and a Station whose look their author
// wrote as a feature, and a big top and its yard told by what stands in them (six second outings, 27 December:
// OR-12524). A place tells a line of itself whatever the line is written of, and is recalled by it when come back to.
const world = `
  Place road "the road" is room outdoors.
  Place camp "the camp" is room outdoors.
  Place top "the big top" is room.
  Passage gate "the gate" is path between road and camp.
  Passage flap "the flap" is path between camp and top.
  Company party "You" of 1 at road.
  Relation camped(place). Initially Assert camped(camp).
  Observe camp_view at ?p as feature when camped(?p) "Straw lies on the ground in rows. Staves are stacked in threes.".
  Thing ring "the ring" at top { State laid "". } Initially Assert state(ring, laid). Relation up(). Initially Assert up().
  Observe ring_scene near ring when up() "Benches rise on scaffolding round the ring. The air smells of sawdust.".
  Goal false.`;

it('tells a line of a place whose only look is a feature of it, or of a thing that stands in it', async () => {
  const t = await Tiny.start(world, { horizon: ['inhabitants', 'probing'] });
  const come = async (way: string, to: string) => {
    await t.perform(`go(t__${way},t__${to})`);
    return [t.leaf.glance?.arrival, t.leaf.glance?.sight?.text];
  };
  expect(await come('gate', 'camp')).toEqual(['first', 'Straw lies on the ground in rows. Staves are stacked in threes.']);
  expect(new Runner(t.session).said().scene.lines.join(' ')).toContain('Straw lies on the ground in rows.');
  expect(await come('flap', 'top')).toEqual(['first',
    'Benches rise on scaffolding round the ring. The air smells of sawdust.']);
  expect(await come('flap', 'camp')).toEqual(['return', 'Straw lies on the ground in rows.']);
});

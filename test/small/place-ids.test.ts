import { describe, expect, it } from 'bun:test';
import { PlaceLint } from '../../src/cli/place-lint';
import { PlaceTemplates } from '../../src/topology/place-templates';
import { Tiny } from '../support/tiny';

// A drawn deep written as Kyr by its own ids (OR-13782): each place is a Place, each way a Passage, and a row's command
// takes a company from the first to the last by them. And its file as the lint reads it.
const T = { __no_id: true }, plain = '=path(place(\'stair\'), place(\'leader\'))';
const wing = 'split(place(\'court\'), [place(\'cell\'), nihil], place(\'dead_end\'))';
const floor = `path(place('stair'), at('wing', ${wing}))`;
describe('the ids of a drawn place', () => {
  it('are names Kyr has, in a world and in a row\'s command', async () => {
    const places = new PlaceTemplates({}, { deep: { ...T, shape: `=down('stairs', ${floor}, ${floor})` } });
    const { graph } = places.strict('k', 'deep');
    const t = await Tiny.start([...graph.places.map(p => `Place ${p.id} "the ${p.id.replaceAll('_', ' ')}" is room.`),
      ...graph.ways.map(w => `Passage ${w.id} "a way" is path between ${w.a} and ${w.b}.`),
      `Company party "You" of 1 at ${graph.entry}.`, 'Goal false.']
      .map(l => `  ${l}`).join('\n'), { horizon: ['probing'] });
    let here = graph.entry;
    for (const next of ['floor1_wing', 'floor1_wing_dead_end', 'floor2', 'floor2_wing', 'floor2_wing_left']) {
      await t.perform(`go(t__${here}__${next},t__${next})`);
      here = next;
    }
    expect(t.where()).toBe('t__floor2_wing_left');
  });
});
describe('a file of templates that draw places, linted', () => {
  const said = (hall: Record<string, unknown>) => PlaceLint.findings('halls.json', JSON.stringify({
    templates: { hall: { ...T, ...hall } } })).map(f => `${f.level} ${f.message}`);
  it('wants a plain shape, and a sound one, that few lives come to', () => {
    expect(said({ shape: '=place(\'hall\')', plain })).toEqual([]);
    expect(said({ shape: '=place(\'hall\')' })).toEqual([expect.stringContaining('has no "plain"')]);
    expect(said({ shape: '=place(\'hall\')', plain: '=kept(\'cache\', place(\'hall\'))' }))
      .toEqual(['error halls.json: hall.plain: There is no cache in hall']);
    expect(said({ shape: '=rooms(2, 3, place(\'hall\'))', plain })).toEqual([
      expect.stringMatching(/^error halls\.json: hall falls to its plain shape 3 times in 3 .*wants 2 to 3 \(72\)$/)]);
  });
});

import { describe, expect, it } from 'bun:test';
import { ModuleSource, ModuleWriter } from 'kyr-lang';
import { KyrTemplates } from '../../src/world/kyr-template';
import { RegionRovers } from '../../src/world/region-rovers';
import { Tiny } from '../support/tiny';

// A country's footpads, now that they stand on its roads (OR-12097; the roads each country's go over: night-rovers).
describe('the footpads of a country\'s roads', () => {
  it('warn a traveller alone at her first level, and let her turn back unhurt', async () => {
    const section = RegionRovers.template.sections.find(s => s.group === 'road')!;
    const once = RegionRovers.template.sections.filter(s => s.group === 'country').flatMap(s => s.lines);
    const t = await Tiny.start(['Module t "The road" {', 'Place green "the green" is room outdoors.',
      'Place road "the long road" is room outdoors.', 'Passage out "the way out along the road" is road between green and road.',
      'Company party "You" of 1 at green.', ...ModuleSource.text([...KyrTemplates.declared(once, {}, 'roving country'),
        ...KyrTemplates.declared(section.lines, { r: 'wr1r', home: 'road', folk: 'human', town: 'the town' }, 'roving')]),
      'Initially Assert haunts(wr1r, road).', 'Goal false.', '}'].join('\n'),
    { party: [{ name: 'Ilse', raceId: 'human', classId: 'warrior' }], horizon: ['inhabitants', 'exploring'] });
    const c = t.campaign, here = () => c.world.one('at', 'party');
    // A day of theirs on this road.
    for (let n = 1; c.world.number(ModuleWriter.call('fortune', 't__wr1r', 't__road')) > 25; n++) {
      c.commitWorld(c.world.apply([{ kind: 'set', call: ModuleWriter.call('dayDice', 'clock'), value: ModuleWriter.number(n) }]));
    }
    await t.play('To the long road');
    expect([here(), t.screen.warned?.id]).toEqual(['t__road', 't__wr1r']);
    await t.play('To the green');
    expect([here(), t.screen.warned, c.world.one('at', 't__wr1r')]).toEqual(['t__green', undefined, 't__road']);
    expect(c.history.flatMap(e => e.combat)).toEqual([]);
  }, 20000);
});

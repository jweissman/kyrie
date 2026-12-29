import { describe, expect, it } from 'bun:test';
import { type LandChart, ModuleSource, ModuleWriter } from 'kyr-lang';
import { Doable } from '../../src/presentation/doable';
import { KyrTemplates } from '../../src/world/kyr-template';
import { RegionRovers } from '../../src/world/region-rovers';
import { Glanced } from '../support/glanced';
import { Tiny } from '../support/tiny';

// A country's footpads, now that they stand on its roads (OR-12097; the roads each country's go over: night-rovers).
class LongRoad {
  static readonly chart: LandChart = { width: 2, height: 1, cover: '..', rivers: [], roads: {}, parts: {},
    places: { t0: 0, t1: 1 } };
  // A green and a road with the band on it, on a day of theirs, and one alone at her first level: the two in one place,
  // or, given the land drawn, each in a hex of its own, as a country's are.
  static async start(chart?: LandChart): Promise<Tiny> {
    const { sections } = RegionRovers.template, road = sections.find(s => s.group === 'road')!;
    const once = sections.filter(s => s.group === 'country').flatMap(s => s.lines);
    const at = (hex: string) => chart ? ` within ${hex}` : '';
    const t = await Tiny.start(['Module t "The road" {', ...chart ? ['Place region "the shire" is region.',
      'Place t0 "the meadows" is wilderness within region.', 'Place t1 "the woods" is wilderness within region.'] : [],
      `Place green "the green" is room${at('t0')} outdoors.`, `Place road "the long road" is room${at('t1')} outdoors.`,
      'Passage out "the way out along the road" is road between green and road.', 'Company party "You" of 1 at green.',
      ...ModuleSource.text([...KyrTemplates.declared(once, {}, 'roving country'),
        ...KyrTemplates.declared(road.lines, { r: 'wr1r', home: 'road', folk: 'human', town: 'the town' }, 'roving')]),
      'Initially Assert haunts(wr1r, road).', 'Goal false.', '}'].join('\n'),
    { party: [{ name: 'Ilse', raceId: 'human', classId: 'warrior' }], horizon: ['inhabitants', 'exploring'],
      ...chart ? { chart } : {} });
    const { campaign: c } = t, day = (n: number) => c.world.apply([{ kind: 'set',
      call: ModuleWriter.call('dayDice', 'clock'), value: ModuleWriter.number(n) }]);
    for (let n = 1; c.world.number(ModuleWriter.call('fortune', 't__wr1r', 't__road')) > 25; n++) { c.commitWorld(day(n)); }
    return t;
  }
  // Where she is, who warns her off, where the band is, and how many fights there have been.
  static of(t: Tiny) {
    return [t.where(), t.screen.warned?.id, t.where('t__wr1r'), t.campaign.history.flatMap(e => e.combat).length];
  }
}
describe('the footpads of a country\'s roads', () => {
  it('warn a traveller alone at her first level, and let her turn back unhurt', async () => {
    const t = await LongRoad.start();
    await t.play('To the long road');
    expect(LongRoad.of(t)).toEqual(['t__road', 't__wr1r', 't__road', 0]);
    await t.play('To the green');
    expect(LongRoad.of(t)).toEqual(['t__green', undefined, 't__road', 0]);
  }, 20000);
  // Told to turn about where every way out goes into another hex, she had no row to do it by: such a way is the map's,
  // and the map is put away before a threat.
  it('and where the road is in a hex of its own, the way she came is a row of the page, its last', async () => {
    const t = await LongRoad.start(LongRoad.chart);
    await t.perform('go(t__out,t__road)');
    expect(LongRoad.of(t)).toEqual(['t__road', 't__wr1r', 't__road', 0]);
    const g = Glanced.of(t.session), rows = Doable.flat(Doable.of(g.glance, g.screen));
    expect(rows.filter(r => /^(?:go|travel|view)\b/.test(r.does ?? '')).map(r => [r.label, r.does]))
      .toEqual([['Back to the green', 'travel:t__green']]);
    const four = g.frame().question!.place!.rows;
    expect([four.length <= 4, four.at(-1)!.label, four.at(-1)!.command]).toEqual([true, 'Back to the green', 'travel:t__green']);
    await t.perform('travel:t__green');
    expect(LongRoad.of(t)).toEqual(['t__green', undefined, 't__road', 0]);
  }, 20000);
});

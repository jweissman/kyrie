import { describe, expect, it } from 'bun:test';
import { PlayTool } from '../../../src/cli/play-tool';
import { ModuleWriter } from 'kyr-lang';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Character › Each standing's start (the owner, 29
// November, evening: "increasing difficulty levels, starting with more resources but less room to maneuver and more
// clocks/advanced challenges from the start";
// doc/design/direction-2026-11-29-standing.md (archived: docs-prune-2026-12-28); the feature map's
// standing-start). On s0, the reference town, the same warrior set out in each of the four standings, come to the
// landing: the purse, the station, what is worn and wielded, how well the shrine's keeper knows the name, and what the
// standing owes from the first (its aims), as a digest. The hero's is today's start. The purse is the wealth chart's
// (OR-7451: a commoner nothing, an
// aristocrat ten thousand, a prince's 1,000,000 not counted); the hero's is the origin's until OR-7518.
class Start {
  static async of(standing: string) {
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', 's0', '--as', 'human/warrior/Wenna',
      '--opening', 'none', '--standing', standing]));
    await journey.step('To the landing at Streamhold');
    const c = journey.session.campaign, w = c.world, n = (name: string, ...args: string[]) =>
      w.number(ModuleWriter.call(name, ...args));
    const f = c.fighters[0]!;
    const station = w.related('stationOf').find(x => x.args[0] === 'party')?.args[1];
    const aims = (journey.screen().aims ?? []).map(a => a.id).filter(id => id.startsWith('standing__'));
    return { purse: n('quantity', 'party', 'gold'), station, weapon: f.equipment.weapon.id,
      armour: f.equipment.armorAc, known: n('standingWith', 'region__s1_priest', 'party'), aims };
  }
}
// OR-8722, 19 December: the first country's places named in Common, its names re-pinned on purpose (Oakhythe is
// Streamhold).
describe('Character › Each standing\'s start', () => {
  it('sets out each of the four with its own purse, kit, name and clock', async () => {
    const [commoner, hero, aristocrat, prince] = await Promise.all(['commoner', 'hero', 'aristocrat', 'prince']
      .map(s => Start.of(s)));
    expect(commoner).toEqual({ purse: 0, station: 'station_commoner', weapon: 'dagger', armour: 0, known: 0,
      aims: ['standing__living'] });
    expect(hero).toEqual({ purse: 12, station: undefined, weapon: hero!.weapon, armour: 5, known: 0,
      aims: [] });
    expect(hero!.weapon).not.toBe('dagger');
    const kit = { weapon: hero!.weapon, armour: hero!.armour };
    // The aristocrat's first aim a crew to hire, not work (the owner, 30 November: "a different starting situation").
    expect(aristocrat).toEqual({ ...kit, purse: 10_000, station: 'station_aristocrat', known: 1,
      aims: ['standing__house_crew', 'standing__house_debt'] });
    expect(prince).toEqual({ ...kit, purse: 1_000_000, station: 'station_prince', known: 2,
      aims: ['standing__succession'] });
  }, 90_000);
});

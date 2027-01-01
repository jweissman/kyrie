import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { PlayTool } from '../../../src/cli/play-tool';
import { ModuleWriter } from 'kyr-lang';
import { GeneratedWorld } from '../../support/generated';
import { MadeLife } from '../../support/made-life';
import { Called } from '../../support/called';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Character › Each standing's start (the owner, 29
// November, evening: "increasing difficulty levels, starting with more resources but less room to maneuver and more
// clocks/advanced challenges from the start";
// doc/design/direction-2026-11-29-standing.md (archived: docs-prune-2026-12-28); the feature map's
// standing-start). On s0, the reference town, the same warrior set out in each of the four standings, come to the
// green: the purse, the station, what is worn and wielded, how well the shrine's keeper knows the name, and what the
// standing owes from the first (its aims), as a digest. The hero's is today's start. The purse is the wealth chart's
// (OR-7451: a commoner nothing, an
// aristocrat ten thousand, a prince's 1,000,000 not counted); the hero's is the origin's until OR-7518.
class Start {
  static async of(standing: string) {
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', 's0', '--as', 'human/warrior/Wenna',
      '--opening', 'none', '--standing', standing]));
    const comes = journey.screen().prose.join(' ');
    await journey.step('To Streamhold green');
    const c = journey.session.campaign, w = c.world, n = (name: string, ...args: string[]) =>
      w.number(ModuleWriter.call(name, ...args));
    const f = c.fighters[0]!;
    const station = w.related('stationOf').find(x => x.args[0] === 'party')?.args[1];
    const aims = (journey.screen().aims ?? []).map(a => a.id).filter(id => id.startsWith('standing__'));
    return { purse: n('quantity', 'party', 'gold'), station, weapon: f.equipment.weapon.id,
      armour: f.equipment.armorAc, known: n('standingWith', 'region__s1_priest', 'party'), aims, comes };
  }
}
// OR-8722, 19 December: the first country's places named in Common, its names re-pinned on purpose (Oakhythe is
// Streamhold).
describe('Character › Each standing\'s start', () => {
  it('sets out each of the four with its own purse, kit, name and clock', async () => {
    const said: string[] = [];
    const [commoner, hero, aristocrat, prince] = (await Promise.all(['commoner', 'hero', 'aristocrat', 'prince']
      .map(s => Start.of(s)))).map(({ comes, ...start }) => { said.push(comes); return start; });
    // What each has come to do is said on the first page, an heir's and a prince's by which business it is (OR-12079).
    const work = /looking for work and short of coin/;
    expect(said.map(x => [work, /to win back its money/, /a deed that will win you your seat/].map(w => w.test(x))))
      .toEqual([[true, false, false], [true, false, false], [false, true, false], [false, false, true]]);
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

// Character › Two lives of one country (the owner, 25 December, of what mattered most in play: "not just being able to
// _create_ a different character but having that difference make a difference in the world"; register OR-11388). Beside
// the standings' starts, one drawing of the reference country serving both. On it two lives are made by the page's own
// making, a thief who was a sailor and a mage who was a scribe, and walk the same first hour: the inn, the store, the
// shrine, and the first of the deep that anything lives in. They are met otherwise, served otherwise, known by other
// people, see other things wrong, and go past what bars them by another way.
describe('Character › Two lives of one country', () => {
  let thief: MadeLife, mage: MadeLife;
  beforeAll(async () => {
    thief = await MadeLife.made({ standing: 'commoner', trade: 'sailor', calling: 'thief' });
    mage = await MadeLife.made({ standing: 'aristocrat', trade: 'scribe', calling: 'mage' });
  }, 120000);
  afterAll(() => { thief = mage = undefined as unknown as MadeLife; });
  it('at the inn: somebody who worked the barges with the one is only glad of the other, and the lock is the thief\'s to see', async () => {
    for (const life of [thief, mage]) { await life.to('taproom'); }
    const called = Called.town(thief.s);
    expect(await thief.talks('traveller')).toBe(called.say('Four years ago, {traveller} worked the same barges as you. ‘My ring is down the well.’'));
    expect(await mage.talks('traveller')).toBe(called.say('‘A new face,’ says {traveller}, and is plainly glad of one.'));
    expect([thief.offers('tie_help'), mage.offers('tie_help')])
      .toEqual([[expect.stringMatching(called.like(/^Fetch {traveller}'s ring · .+ · one try$/))], []]);
    thief.s.campaign.forced = 'pass';
    await thief.does('tie_help');
    thief.s.campaign.forced = undefined;
    expect(thief.holds('grateful', 'region__s1_traveller', 'party')).toBe(true);
    for (const life of [thief, mage]) { await life.leaves(); }
    expect([thief.offers('show_wrong('), mage.offers('show_wrong(')]).toEqual([[called.say('Tell {innkeeper} the lock has been picked at')], []]);
    expect(await thief.does('show_wrong(')).toContain('Tonight’s bed is paid for.');
    expect(thief.holds('warmTo', 'region__s1_innkeeper', 'party')).toBe(true);
  }, 120000);
  it('at the store: shut to the one until he has carried water, and open to the other', async () => {
    for (const life of [thief, mage]) { await life.to('shop'); }
    const [shut, open] = [await thief.talks('merchant'), await mage.talks('merchant')];
    expect(shut).not.toBe(open);
    for (const life of [thief, mage]) { await life.leaves(); }
    const refuses = (l: MadeLife) => l.holds('refusesService', 'region__s1_merchant', 'party');
    expect([refuses(thief), refuses(mage)]).toEqual([true, false]);
    expect([thief.sold(), mage.sold()]).toEqual([false, true]);
    await thief.does('carry_water(');
    expect([refuses(thief), thief.sold()]).toEqual([false, true]);
    expect(mage.offers('show_wrong(')).toEqual([Called.town(mage.s).say('Tell {merchant} a jar is marked wrong')]);
  }, 120000);
  it('at the shrine: the one who read there once is known, and the other has only his errand', async () => {
    for (const life of [thief, mage]) { await life.to('shrine'); }
    // By the row the page leads with, the letter given at one press (29 December). A bare talk, which the mage's page
    // does not offer beside it, had her asking whether he has eaten with the letter still in his pack.
    const [stranger, known] = [await thief.does('give_letter'), await mage.does('give_letter')];
    // Known a turn later, once the letter is given: with whatever is asked next. The giving is answered alone, and what
    // the keeper would ask of the mage waits its turn (OR-14094), where it had been put with the thanks.
    const next = [await thief.does('_priest_matter'), await mage.does('_priest_matter')];
    expect(next.map(x => x.includes('let you use a library that few were let into'))).toEqual([false, true]);
    expect([stranger, known].map(x => x.includes('So the Prior sent you'))).toEqual([true, true]);
  }, 120000);
  it('in the first of the deep: the robbers\' captain is given the sign by the one, and fears the other', async () => {
    const band = 'region__s1_ud_barrow_recess_dwellers', room = 'region__s1_ud_barrow_recess', ways: string[] = [];
    for (const life of [thief, mage]) {
      const c = life.s.campaign as unknown as { world: { apply(c: unknown[]): unknown }; commit(w: unknown): void };
      c.commit(c.world.apply([{ kind: 'assert', call: ModuleWriter.call('granted', 'party', 'light') }]));
      GeneratedWorld.put(life.s, 's1_ud_barrow_chamber'); life.g.look();
      await life.does(`,${room})`);
      ways.push(...life.offers('try_art('));
      life.s.campaign.forced = 'pass';
      await life.does('try_art(');
      life.s.campaign.forced = undefined;
    }
    expect(ways.map(w => w.split(' · ')[0]))
      .toEqual(['Give the thieves\' sign to the robbers\' captain', 'Write a word on the air before the robbers\' captain']);
    expect([thief, mage].map(l => [l.holds('tolerates', band, 'party'), l.holds('at', band, room)])).toEqual([[true, true], [true, false]]);
  }, 120000);
});

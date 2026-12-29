import { describe, expect, it } from 'bun:test';
import { Tiny } from './support/tiny';
import { ColourHoldings } from '../scripts/five-loops/colour-holdings';
import { RegionWoods } from '../src/world/region-woods';
import type { Settlement } from '../src/world/region-writer';

// The old woods go on without the company (register OR-641; the owner's direction of 25 November, §3: "repeatable,
// with conditions that depend on the weather"), by the world's own clock and not by drawing again: woundwort picked on
// the old ride comes up again some dawns later; the old boar killed, a young one takes its wallow some nights after;
// rain shows the boar's runs to anyone; and once the company has been down under the stones, the next wet or windy
// day brings an oak down across the ride with a ring in its roots. The woods as data/generation/town/woods.kyrt
// writes them (RegionWoods), in a fragment: a heart, the one who buys what the woods give, the shrine-keeper who tests
// what the company knows of the stones, a sky, and nowhere else.
const woods = (sky: string) => [
  'Place n "Newmeet" is settlement.',
  'Place n_green "the market-place" is room within n outdoors.',
  'Place elsewhere "somewhere else" is room.',
  // The deep's own site, which a country lays within the town, under it (RegionUndertown).
  'Place n_ud_site "the barrow" is site within n.',
  'Person n_innkeeper "Sable" at n_green { Role "herb-wife". Ancestry human. Peaceable. }',
  'Person n_priest "Ida" at n_green { Role "shrine-keeper". Ancestry human. Peaceable. }',
  `Thing sky "the sky" at n is scenery { State weather_fair "Fair.". State weather_${sky} "${sky}.". }`,
  `Initially Assert state(sky, weather_fair).`,
  ...RegionWoods.lines({ id: 'n', name: 'Newmeet' } as Settlement,
    { w: 'n_ud', site: 'the barrow', old: 'the Barrow-Kin', sky: ['fair', sky] }),
].join('\n');
// A fact as the world holds it.
const call = (name: string, ...args: string[]) => ({ kind: 'call' as const, name, args });
const days = async (t: Tiny, n: number) => {
  for (let i = 0; i < n; i++) { await t.play('?Wait until dark', '?Wait until first light'); }
};
describe('the old woods', () => {
  it('grow their woundwort back on the ride some dawns after it is picked', async () => {
    const t = await Tiny.start(`${woods('rainy')}\nCompany party "You" of 1 at n_wood_ride.\nGoal false.`, { horizon: ['probing', 'inhabitants', 'belongings'] });
    const up = () => t.world.test(call('t__n_wood_up', 't__n_wood'));
    await t.play('Search here', '^Pick the woundwort$');
    expect(up()).toBe(false);
    // As often as it is picked, never a last bunch (OR-11051).
    for (const picked of [1, 2, 3]) {
      await days(t, 4);
      expect([picked, up()]).toEqual([picked, true]);
      expect(t.journey.seen()).toMatch(/come up again/);
      await t.play('^Pick the woundwort$');
      expect([picked, up()]).toEqual([picked, false]);
    }
  });
  // The herbs' loop (OR-11051): from the dawn after the first descent, out of draughts, the herb is an aim; a bunch
  // brought is a draught for no coin; with one in the pack nothing is asked for, and with it gone it is asked again.
  it('are gone back to for a draught, and again once it is gone', async () => {
    const t = await Tiny.start(`${woods('rainy')}\nCompany party "You" of 1 at n_ud.
      Initially Assert knows(party, n_wood_door). Initially Assert knows(party, n_wood_stones_known).\nGoal false.`,
    { horizon: ['probing', 'inhabitants', 'belongings'] });
    const aims = () => (t.screen.aims ?? []).map(a => a.id).filter(id => /_wood_(ask|fetch|bring)$/.test(id));
    const kinds = () => t.world.related('ownedItem').filter(r => /member_/.test(r.args[1]!))
      .map(r => t.world.one('itemKind', r.args[0]!)).filter(k => /herbs|minor_healing/.test(k ?? ''));
    const coin = () => t.world.number(call('quantity', 'party', 'gold'));
    await t.play('>t__n_wood_ride', '>t__n_wood_edge', '>t__n_green');
    // The evening of the return has its own business, and nothing is said of it.
    await t.play('?Talk to Sable');
    expect(aims()).toEqual([]);
    await t.play('?Take your leave');
    await days(t, 1);
    expect(aims()).toEqual(['t__n_wood_ask']);
    await t.play('?Talk to Sable');
    // She has it to say, and it is the aim's from there: gold all the way, its own act at each end.
    // At the ride, before it is followed: one row, the deed itself, never a decision beside it (HeldLead).
    await t.play('>t__n_wood_edge', '>t__n_wood_ride');
    expect(t.glance.offer!.primary.map(o => o.label).filter(x => /woundwort|aim/i.test(x))).toEqual(['Pick the woundwort']);
    t.follow('n_wood_fetch');
    const gold = () => t.glance.offer!.primary.filter(o => o.aspects.includes('undertaking')).map(o => o.label);
    expect(aims()).toEqual(['t__n_wood_fetch']);
    expect(gold()).toEqual(['Pick the woundwort']);
    await t.play('^Pick the woundwort$');
    expect([aims(), kinds()]).toEqual([['t__n_wood_bring'], ['herbs']]);
    const had = coin();
    t.follow('n_wood_bring');
    await t.play('>t__n_wood_edge', '>t__n_green');
    expect(gold()).toEqual(['Talk to Sable']);
    // For the steeping, not for whatever else pays or is asked there (OR-12173).
    expect(t.glance.acts[0]).toMatchObject({ label: 'Talk to Sable', for: 't__n_wood_steep' });
    // The week's reading sees what the company carries (scripts/five-loops.ts).
    const held = () => { const h = ColourHoldings.holdings(t); return [h.green.size, h.draughts]; };
    expect(held()).toEqual([1, 0]);
    // Said without her name: in her own talk a row leaves it out, and "Have Sable steep your herbs" had lost its sense.
    await t.play('^Have your herbs steeped for a draught$');
    expect([aims(), kinds(), coin(), held()]).toEqual([[], ['minor_healing_potion'], had, [0, 1]]);
    await days(t, 4);
    expect(aims()).toEqual([]);
    await t.play('?minor potion of healing: Set down here$');
    expect(aims()).toEqual(['t__n_wood_fetch']);
    // Had some other way, a draught takes the reason to pick away, and no herb is said to be picked (OR-13497).
    t.follow('n_wood_fetch');
    await t.perform(t.session.campaign.offered().find(o => o.id.startsWith('take_item(party,minor_healing_potion'))!.id);
    expect(aims()).toEqual([]);
    expect(JSON.stringify(t.leaf.exchange?.lines ?? [])).not.toMatch(/aim is met/);
  });
  // Somebody whose mother's bell was in the pack had greeted it with "Woundwort closes cuts" (the blind returner of 27
  // December, P241; OR-12604).
  it('are not spoken of to a company with a thing of hers in its pack, nor an aim, until it is given up', async () => {
    const t = await Tiny.start(`${woods('rainy')}
      Kind bell_kind "a bell" is gear worth 6 weighing 1 described "A bronze hand-bell.".
      Item bell "a bronze hand-bell" is bell_kind at n_green. Initially Assert wontBuy(n_innkeeper, bell).
      Company party "You" of 1 at n_green. Initially Assert n_wood_due(party).
      Initially Assert knows(party, n_wood_stones_known).\nGoal false.`,
    { horizon: ['probing', 'inhabitants', 'belongings'] });
    const asked = async () => {
      const aims = (t.screen.aims ?? []).filter(a => a.id.endsWith('_wood_ask')).length, from = t.journey.taken.length;
      await t.play('Talk to Sable');
      return [aims, t.journey.taken.slice(from).some(x => x.told?.includes('closes cuts'))];
    };
    await t.play('^Take$');
    expect(await asked()).toEqual([0, false]);
    await t.play('?Take your leave', '^a bronze hand-bell: Set down here$');
    expect(await asked()).toEqual([1, true]);
  });
  // Below, the herb had been the aim, and the gold turned the company round at the stair and in the rooms past it (the
  // world gate's indebted lives; s3's week, 24 December): the stair is the town's, the rooms the deep's own site's,
  // which itself stands in the town (tazegoze's cleric, led out of the barrow for a draught and straight back in).
  it('call nobody back from the deep for their herbs', async () => {
    const t = await Tiny.start(`${woods('rainy')}
      Place n_ud_room "the passage" is room within n_ud_site.
      Passage n_ud_way "the way in" is path between n_ud and n_ud_room.
      Company party "You" of 1 at n_ud_room.
      Initially Assert n_wood_steeps(party). Initially Assert n_wood_due(party).
      Initially Assert knows(party, n_wood_wort). Initially Assert knows(party, n_wood_door).
      Initially Assert knows(party, n_wood_stones_known).\nGoal false.`,
    { horizon: ['probing', 'inhabitants', 'belongings'] });
    const herbs = () => (t.screen.aims ?? []).map(a => a.id).filter(id => /_wood_(ask|fetch|bring)$/.test(id));
    expect(herbs()).toEqual([]);
    await t.play('>t__n_ud');
    expect(herbs()).toEqual([]);
    await t.play('>t__n_wood_ride');
    expect(herbs()).toEqual(['t__n_wood_fetch']);
  });
  it('show the boar\'s runs in the rain, and bring an oak down in bad weather once the company has been under them', async () => {
    // A mage, who has no woodcraft to see the runs by in fair weather.
    const t = await Tiny.start(`${woods('rainy')}\nCompany party "You" of 1 at n_ud.
      Initially Assert knows(party, n_wood_door). Initially Assert knows(party, n_wood_stones_known).\nGoal false.`,
    { horizon: ['probing', 'inhabitants', 'belongings'], party: [{ name: 'Ama', raceId: 'human', classId: 'mage' } as never] });
    await t.play('>t__n_wood_ride');
    const tracks = () => t.world.test(call('knows', 'party', 't__n_wood_tracks'));
    expect([tracks(), t.world.one('at', 't__n_wood_windfall_ring')]).toEqual([false, 't__elsewhere']);
    t.campaign.commitWorld(t.world.apply([
      { kind: 'retract', call: call('state', 't__sky', 't__weather_fair') },
      { kind: 'assert', call: call('state', 't__sky', 't__weather_rainy') }]));
    await t.play('>t__n_wood_burners', '>t__n_wood_ride');
    expect(tracks()).toBe(true);
    expect(t.world.one('at', 't__n_wood_windfall_ring')).toBe('t__n_wood_ride');
    expect(t.journey.seen()).toMatch(/An oak has come down across the ride/);
  });
  it('have a young boar in the old one\'s wallow some nights after it is killed', async () => {
    const t = await Tiny.start(`${woods('rainy')}\nCompany party "You" of 1 at n_wood_wallow.
      Initially Assert established(n_wood_tracks). Initially Assert knows(party, n_wood_tracks).\nGoal false.`,
      { horizon: ['probing', 'inhabitants', 'belongings'], party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior', level: 6 } as never] });
    await t.journey.fight('^Attack');
    await t.play('>t__n_wood_ride');
    await days(t, 6);
    expect(t.world.one('at', 't__n_wood_young')).toBe('t__n_wood_wallow');
  });
});

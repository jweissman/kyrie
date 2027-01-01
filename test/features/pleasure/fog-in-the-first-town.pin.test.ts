import { Tiny } from '../../support/tiny';
import { KyrTemplates } from '../../../src/world/kyr-template';
import uneasy from '../../../data/generation/town/uneasy.kyrt' with { type: 'text' };
import { describe, expect, it } from 'bun:test';
import { Presence } from '../../../src/presentation/presence';
import { Runner, type Said } from '../../../src/cli/runner';
import { ScreenModel } from '../../../src/ui/screen-model';
import { RunnerFind } from '../../support/runner-find';
import { Glanced } from '../../support/glanced';
import type { Journey } from '../../../src/session/journey';
import { MenuTree } from '../../../src/frame/menu-tree';
import { EngagedRows } from '../../support/engaged-rows';
import { ModuleWriter } from 'kyr-lang';
import { Instruments } from '../../../src/presentation/instruments';
import { NightSky } from '../../../src/narrative/night-sky';
import { Kept } from '../../support/kept';
import { Called } from '../../support/called';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Pleasure › Fog in the first town (the arcana's first
// proof: "one table at the first town's inn"; register OR-2582;
// doc/design/arcana-2026-11-29.md (archived: docs-prune-2026-12-28)). In the reference
// game (s0), the first town has no inn: whoever comes out of the woods comes first to Trader 2's house, to the fire,
// and Morwen Ashlock deals there (ReferenceSettlement.table). Sat down to, the hand is the whole frame, the engine
// saying the table as it stands for every client to draw. A whole world: CI's suite, away from the push lane.
// Since 28 December a life begins in a village, and this is the country's town, nearest by road (DR-510): the table,
// the tavern's keeper, the hero and the wizard are s0's Brookfast's, at the Merry Spear.
const town = 'region__s3', landing = /^(?:Out t|T)o the landing at Brookfast/;
const inn = /^(?:Into|To|Out to) (?:the taproom of )?the Merry Spear/;
// Of the house's keeper, by a row whose words are as long as his name lets them be.
const about = /^(?:(?:Ask .+|Talk to .+ — ask) about|[^:]+:) Garrick Thorne$/;
const come = async (journey: Journey, room: string) => { await journey.play(`>s3_${room}`); };
const rows = (s: Said) => [...s.offer.primary, ...s.offer.rest].flatMap(o => [o, ...o.opens ?? []]).map(o => o.label);
// OR-8722, 19 December: the first country's places named in Common, its names re-pinned on purpose (Oakhythe is
// Streamhold).
describe('Pleasure › Fog in the first town', () => {
  it('is dealt at the fire in the house where the woods\' finds are sold, through the four', async () => {
    const journey = await Kept.asked(['--world', 's0', '--as', 'human/thief/Wenna']);
    const r = new Runner(journey.session), c = journey.session.campaign;
    await come(journey, 'taproom');
    let s = r.said() as Said;
    expect(rows(s).some(l => /^Sit down across from Morwen Ashlock/.test(l))).toBe(true);
    // The reading is offered once a hand has been sat out: the first visit offers the hand alone.
    expect(rows(s).some(l => /^Ask Morwen Ashlock to read the old cards/.test(l))).toBe(false);
    s = await RunnerFind.act(r, s, /^Sit down across from Morwen Ashlock/);
    expect(ScreenModel.build(c).engaged?.table).toEqual({ mine: 0, hers: 0, theirs: 'magician', carried: [] });
    expect(rows(s).filter(l => /^(Play the trick|Watch her hands|Cheat back|Lay your cards)/.test(l))).toHaveLength(4);
  }, 120000);
  // OR-6160 (the owner's play, 1 December: a soft-lock at the table): the four had been "the cards on the window
  // table", the way to the landing and the character, none of the hand's moves among them, and the Spectrum's table
  // drew those rows and nothing they opened. Sat down to, the hand's moves are the four, by their commands, for every
  // client; no row of the question does nothing; the way out is a deliberate page further, and walks out on the hand
  // to where it says.
  it('is played from the four, every row doing something, and left where the way out says (OR-6160)', async () => {
    const journey = await Kept.asked(['--world', 's0', '--as', 'human/thief/Wenna']);
    const r = new Runner(journey.session), c = journey.session.campaign;
    await come(journey, 'taproom');
    let s = r.said() as Said;
    s = await RunnerFind.act(r, s, /^Sit down across from Morwen Ashlock/);
    expect(s.offer.primary.map(o => o.label).filter(l => /^(Play the trick|Watch her hands|Cheat back|Lay your cards)/
      .test(l))).toHaveLength(4);
    const frame = Glanced.of(journey.session).frame(), first = MenuTree.question(frame, journey.session.focus).place!;
    expect(first.rows.slice(0, 4).every(x => /_cards_(straight|watch|cheat|lay)\(/.test(x.command ?? ''))).toBe(true);
    expect(EngagedRows.idle(frame)).toEqual([]);
    const later = [1, 2, 3].flatMap(page => MenuTree.question(frame, { kind: 'place', page }).place!.rows);
    expect(later.some(x => landing.test(x.label))).toBe(true);
    s = await RunnerFind.act(r, s, landing);
    expect(ScreenModel.build(c).engaged).toBeUndefined();
    expect(ScreenModel.build(c).place.id).toBe(`${town}_green`);
  }, 120000);
});
// The window table's endings (the-window-table, written in Iscoed, the kept world no life is given), played on the s0
// table every life sits at (Fun Friday, 24 December; fun-friday-review.md): a hand laid down, then a second sitting
// with her tell; a hand walked out on, and remembered; a cheat caught, and never dealt in again. One world, as played.
describe('Pleasure › Fog in the first town, sat at again', () => {
  const said = (s: Said) => s.scene.lines.join(' ').replace(/[‘’]/g, "'");
  const sit = /^Sit down across from Morwen Ashlock/;
  it('has a tell at the second sitting; is walked out on and remembered; and a caught cheat is never dealt in again',
    async () => {
    const journey = await Kept.asked(['--world', 's0', '--as', 'human/thief/Wenna']);
    const r = new Runner(journey.session), c = journey.session.campaign;
    const engaged = () => ScreenModel.build(c).engaged?.id;
    await come(journey, 'taproom');
    let s = r.said() as Said;
    s = await RunnerFind.act(r, s, sit);
    s = await RunnerFind.act(r, s, /^Lay your cards down/);
    expect(said(s)).toContain('Knowing when is most of it');
    // The second sitting: her tell, and the hand's four watched by it.
    s = await RunnerFind.act(r, s, sit);
    expect(said(s)).toContain('Her thumb taps the pack twice');
    expect(s.offer.primary.map(o => o.label).filter(l => /^(Play the trick|Watch her thumb|Cheat back|Lay your cards)/
      .test(l))).toHaveLength(4);
    s = await RunnerFind.act(r, s, /^Watch her thumb on the pack/);
    expect(said(s)).toMatch(/So that's what it does|Thought you'd seen that/);
    // Walked out on, mid-hand, to the landing; come back, she remembers.
    s = await RunnerFind.act(r, s, landing);
    expect(engaged()).toBeUndefined();
    s = await RunnerFind.act(r, s, inn);
    s = await RunnerFind.act(r, s, /^Talk to Morwen Ashlock/);
    expect(said(s)).toContain('You left your cards on my table');
    s = await RunnerFind.act(r, s, /^Leave it there…$/);
    // Cheated at, hand after hand, until she catches it: then never dealt in again.
    for (let hands = 0; hands < 8 && rows(s).some(l => sit.test(l)); hands++) {
      s = await RunnerFind.act(r, s, sit);
      for (let tricks = 0; tricks < 2 && engaged(); tricks++) { s = await RunnerFind.act(r, s, /^Cheat back/); }
      if (/At my table, I cheat/.test(said(s))) { break; }
    }
    expect(said(s)).toContain('At my table, I cheat');
    expect(engaged()).toBeUndefined();
    expect(rows(s).some(l => sit.test(l))).toBe(false);
  }, 120000);
});
// The owner's town encounters of 6 December (uneasy.kyrt;
// doc/design/teleplays/town-antlers.md (archived: docs-prune-2026-12-28)),
// played in the same first town by the rows a player sees: each found by noticing or asking, each ending in a change
// the world keeps. A whole world each, so here beside the table's, in CI's suite.
const said = (r: Runner) => r.said() as Said;
const text = (s: Said) => s.scene.lines.join(' ').replace(/[‘’]/g, "'");
describe('Pleasure › The antler tavern (a Fun Friday)', () => {
  it('asks the room made over one way, keeps it, and takes the company after the elk next morning', async () => {
    const journey = await Kept.asked(['--world', 's0', '--as', 'human/ranger/Wenna']);
    const r = new Runner(journey.session), c = journey.session.campaign;
    await come(journey, 'taproom');
    let s = said(r);
    // Asked within his talk: "Talk to Oswy Hart" among the four only opens it, as it says (OR-8201).
    s = await RunnerFind.act(r, s, /^Ask Oswy Hart about the antlers/);
    expect(text(s)).toContain("The seventeenth isn't delighting nobody.");
    s = await RunnerFind.act(r, s, /^Take your leave of Oswy Hart/);
    s = await RunnerFind.act(r, s, /^(?:Out t|T)o the bare room over the taproom/);
    s = await RunnerFind.act(r, s, /^Ask Bet Hart what the room should be/);
    expect(text(s)).toContain('A room, not a forest!');
    s = await RunnerFind.act(r, s, /^Wash the walls green/);
    expect(c.world.one('state', `${town}_ant_room`)).toMatch(/greenwood$/);
    // No hunt before the morning after (re-premised 6 December, town-1210: asked of Oswy in the taproom from first
    // light, no rule moving him to the woods' edge, which the golden walk's reads had paid for on every turn).
    s = await RunnerFind.act(r, s, inn);
    expect(rows(s).some(l => /^Go after the elk/.test(l))).toBe(false);
    s = await RunnerFind.act(r, s, /^Wait until dark/);
    s = await RunnerFind.act(r, s, /^Wait until first light/);
    const food = () => c.world.number(ModuleWriter.call('quantity', 'party', 'rations'));
    const before = food();
    s = await RunnerFind.act(r, s, /^Go after the elk with Oswy Hart/);
    const got = text(s);
    expect(got.includes('four days of smoked venison') ? food() - before : 4).toBe(4);
    expect(/smoked venison|Twig!/.test(got)).toBe(true);
  }, 180000);
});
describe('World › The fading folk hero', () => {
  it('is found by asking, and the secret kept once the wolf is down pays and shows on the green', async () => {
    const journey = await Kept.asked(['--world', 's0', '--as', 'human/warrior/Aud']);
    const r = new Runner(journey.session), c = journey.session.campaign;
    const coin = () => c.world.number(ModuleWriter.call('quantity', 'party', 'gold'));
    await come(journey, 'taproom');
    let s = said(r);
    // The house's keeper is asked once Garrick has told his own tale (6 December, town-1210).
    s = await RunnerFind.act(r, s, /^Ask Garrick Thorne about the Blackwater wolf/);
    s = await RunnerFind.act(r, s, /^Take your leave of Garrick Thorne/);
    s = await RunnerFind.act(r, s, about);
    expect(text(s)).toContain('His fingers shake so, he drinks with two.');
    s = await RunnerFind.act(r, s, /^Ask Garrick Thorne about his hand/);
    expect(text(s)).toContain('Twelve coin, and not a word to the children.');
    s = await RunnerFind.act(r, s, /^Say you will kill it for him/);
    c.commitWorld(c.world.apply([{ kind: 'retract', call: ModuleWriter.call('able', `${town}_th_wolves`) }]));
    const before = coin();
    s = await RunnerFind.act(r, said(r), /^Give Garrick Thorne the pelt/);
    expect(coin()).toBe(before + 12);
    // And Time, a card of the lesser arcana (OR-8179), laid on the coins.
    expect(c.world.test(ModuleWriter.call('holding', 'party', 'lesser_time'))).toBe(true);
    s = await RunnerFind.act(r, s, landing);
    expect(text(r.said('look') as Said)).toContain("A wolf's pelt hangs on Garrick Thorne's door");
  }, 180000);
  // Told, the legend is shaken by belief's own law, not a flag of the encounter's: the children heard that his hand
  // shakes (the corpus thread, doc/design/worked-example-2026-12-10-fading-hero.md (archived: docs-prune-2026-12-28)),
  // and the bargain is broken unpaid.
  it('told, shakes the children\'s legend by what they heard, and pays nothing', async () => {
    const journey = await Kept.asked(['--world', 's0', '--as', 'human/warrior/Aud']);
    const r = new Runner(journey.session), c = journey.session.campaign;
    const coin = () => c.world.number(ModuleWriter.call('quantity', 'party', 'gold'));
    await come(journey, 'taproom');
    let s = said(r);
    s = await RunnerFind.act(r, s, /^Ask Garrick Thorne about the Blackwater wolf/);
    s = await RunnerFind.act(r, s, /^Take your leave of Garrick Thorne/);
    s = await RunnerFind.act(r, s, about);
    s = await RunnerFind.act(r, s, /^Ask Garrick Thorne about his hand/);
    s = await RunnerFind.act(r, s, /^Say you will kill it for him/);
    s = await RunnerFind.act(r, s, landing);
    c.commitWorld(c.world.apply([{ kind: 'retract', call: ModuleWriter.call('able', `${town}_th_wolves`) }]));
    const before = coin();
    s = await RunnerFind.act(r, said(r), /^Tell the children on the green the truth/);
    expect(text(s)).toContain("'It wasn't Garrick?' says Wat");
    expect(c.world.number(ModuleWriter.call('conviction', `${town}_th_wat`, `${town}_th_hero`))).toBe(1);
    expect(c.world.test(ModuleWriter.call('reasoned', `${town}_th_wat`, `${town}_th_hero`))).toBe(true);
    expect(coin()).toBe(before);
    // The green shows it: the door shut, the wolf game no longer played (what is sensed there, whether or not the
    // look has room to say it).
    const sensed = Presence.sensed(Presence.stand(c, 'party')).map(o => o.id);
    expect(sensed).toContain(`${town}_th_truth`);
    expect(sensed).not.toContain(`${town}_th_play`);
  }, 180000);
});
describe('World › The Wizard of the Wicks', () => {
  it('keeps the waxwork in the shop and lets the company reheat set wax after a failed scrape', async () => {
    const door = KyrTemplates.parse(uneasy).sections.find(s => s.group === 'door' && s.option === 'wicks')!;
    const kit = KyrTemplates.fill(door.lines, { t: 'town' }).join('\n');
    const t = await Tiny.start(`
      Place town "the town" is settlement.
      Place town_green "the green" is room within town outdoors.
      Company party "You" of 1 at town_wk_shop.
      ${kit}
      Goal false.`);
    const j = t.journey;
    const heat = 'Stoke the stove', scrape = 'Scrape the soft wax';
    j.assert('t__town_wk_asked', 'party');
    await j.play(heat);
    expect(j.find(scrape)).toBeDefined();
    j.put('party', 't__town_green');
    expect(j.find(scrape)).toBeUndefined();
    j.put('party', 't__town_wk_shop');
    j.roll('fail');
    await j.play(scrape);
    expect(j.latest).toContain('Stoke the stove again!');
    expect(j.find(scrape)).toBeUndefined();
    expect(j.find(heat)).toBeDefined();
    await j.play(heat);
    j.roll('pass');
    await j.play(scrape, 'Search the cabinets');
    expect(j.holds('holding', 'party', 'the_wick')).toBe(true);
    expect(j.find(heat)).toBeUndefined();
  });
  it('is found by the wax under his door, and cleaning his waxworks gives the Wick, which lends augury', async () => {
    const journey = await Kept.asked(['--world', 's0', '--as', 'human/warrior/Aud']);
    const r = new Runner(journey.session), c = journey.session.campaign;
    await come(journey, 'green');
    let s = said(r);
    s = await RunnerFind.act(r, s, /^To the Wizard of the Wicks' shop/);
    s = await RunnerFind.act(r, s, /^Offer the Wizard of the Wicks a hand/);
    s = await RunnerFind.act(r, s, /^Stoke the stove/);
    for (let i = 0; i < 8 && !rows(s).some(l => /^Search the cabinets/.test(l)); i++) {
      if (rows(s).some(l => /^Stoke the stove/.test(l))) { s = await RunnerFind.act(r, s, /^Stoke the stove/); }
      s = await RunnerFind.act(r, s, /^Scrape the soft wax/);
    }
    for (let i = 0; i < 8 && rows(s).some(l => /^Search the cabinets/.test(l)); i++) {
      s = await RunnerFind.act(r, s, /^Search the cabinets/);
    }
    expect(text(s)).toContain('the mother of them all');
    expect(c.world.test(ModuleWriter.call('holding', 'party', 'the_wick'))).toBe(true);
  }, 180000);
});
// Pleasure › The night sky, for every life (Fun Friday, 24 December; the Fun Friday review of 23 December). A thief in
// the reference game, who cannot read the stars, had been told only "The stars come out one at a time, then all at
// once." Anyone sees the moon by its phase, the weather in the sky, and the month's bright star by the name everyone
// knows it by: all read from the sky instrument (NightSky.of), which lying back opens.
describe('Pleasure › The night sky, for every life', () => {
  const told = (s: Said) => s.scene.lines.join(' ');
  it('tells a thief on s0 the moon and the weather in the sky\'s own terms, and opens the sky', async () => {
    const journey = await Kept.asked(['--world', 's0', '--as', 'human/thief/Wenna']);
    const r = new Runner(journey.session), c = journey.session.campaign;
    let s = await RunnerFind.act(r, r.said() as Said, /^To Streamhold green/);
    for (let i = 0; i < 4 && !c.world.test(ModuleWriter.call('dark')); i++) {
      s = await RunnerFind.act(r, s, /^Wait until dark/);
    }
    const weather = (kind: string) => {
      const was = c.world.related('state').find(x => x.args[0] === 'region__sky')!.args[1]!;
      c.commitWorld(c.world.apply([{ kind: 'retract', call: ModuleWriter.call('state', 'region__sky', was) },
        { kind: 'assert', call: ModuleWriter.call('state', 'region__sky', `region__weather_${kind}`) }]));
    };
    const sky = () => Instruments.of(c, ScreenModel.build(c)).find(i => i.id === 'sky')!;
    const screen = ScreenModel.build(c);
    const night = NightSky.of(c, { place: screen.place.id, daylight: screen.expedition.daylight })!;
    // No sign for one who cannot read the stars; the moon and the month's bright star for anyone.
    expect(night.sign).toBeUndefined();
    expect(night.star).toBeDefined();
    expect(sky().said).toBe(`${night.moon[0]!.toUpperCase()}${night.moon.slice(1)}, and ${night.star} in the south.`);
    expect(sky().open).toBeUndefined();
    // Windy: the cloud going over the moon, and the star between.
    weather('windy');
    s = await RunnerFind.act(r, s, /^Lie back and watch the sky/);
    expect(told(s)).toContain(night.moon);
    expect(told(s)).toMatch(/wind|cloud/);
    expect(told(s)).toContain(night.star!);
    expect(told(s)).not.toMatch(/The stars come out one at a time, then all at once\./);
    // Lying back opens the sky instrument, which reads the same moon the telling told.
    expect(sky()).toMatchObject({ open: true, relevant: true });
    // Rain: the moon unseen behind it, still by its phase.
    weather('rainy');
    s = await RunnerFind.act(r, s, /^Lie back and watch the sky/);
    expect(told(s)).toContain(night.moon);
    expect(told(s)).toMatch(/[Rr]ain/);
    // The next act puts it away.
    s = await RunnerFind.act(r, s, /^Wait a while/);
    expect(sky().open).toBeUndefined();
  }, 120000);
});
// Pleasure › A lead to the waterside (Fun Friday, 24 December; the Fun Friday review of 23 December: the waterside's
// boat, riddle and drawing were a map journey from the first town, and nobody there spoke of them). Of an afternoon a
// girl brings eels to the green at Streamhold; one who has seen her asks the innkeeper where she comes from, and is
// told the village by name and why to go (RegionWaterside.lead). Known, it is on the map once a map is bought: a reason
// to open it that is not a fight. Never among the four on arrival, and never gold.
describe('Pleasure › A lead to the waterside', () => {
  const text = (s: Said) => s.scene.lines.join(' ').replace(/[‘’]/g, "'");
  const all = (s: Said) => [...s.offer.primary, ...s.offer.rest].flatMap(o => [o, ...o.opens ?? []]);
  it('is seen at the landing, asked of the innkeeper, named, and opens the map toward the boats', async () => {
    const journey = await Kept.asked(['--world', 's0', '--as', 'human/thief/Wenna']);
    const r = new Runner(journey.session), c = journey.session.campaign;
    const called = Called.town(journey);
    const knows = (fact: string) => c.world.test(ModuleWriter.call('knows', 'party', fact));
    // Not asked on grounds the character has not got: the innkeeper has nothing to say of it before the boat is seen.
    // (The village's green, and his house a door off it: DR-510, 28 December.)
    let s = await RunnerFind.act(r, r.said() as Said, /^To Streamhold green/);
    s = await RunnerFind.act(r, s, called.like(/^To {innkeeper}'s house/));
    expect(all(s).some(o => /girl with the eels/.test(o.label))).toBe(false);
    s = await RunnerFind.act(r, s, /^To Streamhold green/);
    for (let i = 0; i < 10 && !knows('region__s1_ws_seen'); i++) { s = await RunnerFind.act(r, s, /^Wait an hour/); }
    expect(text(s)).toContain('A girl crosses the green with a basket of eels, her skirts soaked from rowing.');
    // Found, not handed out: not among the four on coming back to the house.
    s = await RunnerFind.act(r, s, called.like(/^To {innkeeper}'s house/));
    expect(s.offer.primary.some(o => /girl with the eels/.test(o.label))).toBe(false);
    // Asked first who would come along, as every keeper of the village is, and then of what was seen.
    // He puts his own question at the same press (OR-13434), and is answered first.
    s = await RunnerFind.act(r, s, called.like(/^(Ask {innkeeper}|{innkeeper}:) who would come along/));
    s = await RunnerFind.act(r, s, /^Say you are going up to the old stones/);
    // And then who goes along (OR-7330), which is answered before anything else is asked of him.
    s = await RunnerFind.act(r, s, /^Say you know no one here/);
    s = await RunnerFind.act(r, s, called.like(/^Ask {innkeeper} where the girl with the eels comes from/));
    expect(text(s)).toMatch(called.like(/^'Brookfast,' says {innkeeper}\. '\w+ keeps the boats there/));
    expect(knows('region__s1_ws_heard')).toBe(true);
    // A lead, not an aim: no gold toward it.
    expect(all(s).filter(o => o.aspects.includes('undertaking')).some(o => /Brookfast/.test(o.label))).toBe(false);
    // The map had, as the fourth level gives it (OR-11254), and opened: the boats are somewhere to set out for.
    c.commitWorld(c.world.apply([{ kind: 'assert', call: ModuleWriter.call('earned', 'party', 'the_map') }]));
    c.refreshProjection();
    s = await RunnerFind.act(r, s, /^Leave it there…$/);
    s = await RunnerFind.act(r, s, /^Open the world map/);
    expect(all(s).map(o => o.label)).toContain('Set out for the waterside at Brookfast');
    // Gone to, the boat is lent and rowed out in the evening.
    s = await RunnerFind.act(r, s, /^Set out for the waterside at Brookfast/);
    // (Called over to the town's green on the way, the company goes on from there.)
    expect(c.world.one('at', 'party')).toMatch(/^region__s3_/);
    if (c.world.one('at', 'party') !== `${town}_waterside`) { s = await RunnerFind.act(r, s, /^To the waterside at Brookfast/); }
    expect(c.world.one('at', 'party')).toBe(`${town}_waterside`);
    s = await RunnerFind.act(r, s, /^Ask \w+ for the loan of a boat/);
    s = await RunnerFind.act(r, s, /^Row out from the jetty/);
    expect(text(s)).toMatch(/You pull out/);
  }, 120000);
});

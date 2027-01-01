import { describe, expect, it } from 'bun:test';
import { WorldAssembler } from '../src/world/world-assembler';
import { ModuleInstallations } from '../src/campaign/module-installations';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { PlaySession } from '../src/session/play-session';
import { Floors } from '../src/presentation/floors';
import { PlayerView } from '../src/presentation/player-view';
import { ActionFeedbackView } from '../src/presentation/action-feedback';
import { ModuleWriter } from 'kyr-lang';
import { EventDelta } from '../src/record/event-delta';
import { Travel } from '../src/session/travel';
import { Terrain } from '../src/world/land/terrain';
import { RegionGeography } from '../src/world/region-geography';
import { RegionMeetings, type Meeting } from '../src/world/region-meetings';
import { RegionTracts } from '../src/world/region-tracts';
import { RegionSites } from '../src/world/region-sites';
import type { Region } from '../src/world/region-writer';
import { RegionElements } from '../src/world/region-elements';
import { Journey } from '../src/session/journey';
import { ScreenModel } from '../src/ui/screen-model';
import { Scenery } from '../src/ui/scenery';
import { PaintedSky } from '../src/ui/painted-sky';
import { GeneratedWorld } from './support/generated';
import { Glanced } from './support/glanced';
import { Played } from './support/played';
import { Park } from './support/park';
import { MapHad } from './support/map-had';

// What is met with in the open country (the owner's OWN-27): a few dozen stretches of each country hold something,
// drawn by their land from data/generation/wild/meetings.kyrt, one near each town at the edge of what it knows; a
// meeting that leads somewhere gives the way to a site beyond (REV-08); a cache has its sign before it is searched
// for, and a search where nothing is hidden says so (REV-02); and a journey across the country stops at a meeting the
// first time it comes to it.
class Wild {
  static readonly seeds = Array.from({ length: 30 }, (_, i) => `lake${i}`);
  // What is done of each story of somebody the land grew, and what is seen or said after it.
  // tell: what the one of the nearest town who brought it up is told of how it ended.
  static readonly plays: Record<string, { tell: string; acts: string[]; after: RegExp; left: RegExp }> = {
    lamp: { tell: 'the lamp is hung', acts: ['Ask {who} about the empty ring', 'To the lakeside', 'Dive for the lamp', 'To the fishing-hut',
      'Hang the lamp'], after: /the lamp burns green/, left: /door still hangs empty/ },
    bell: { tell: 'the bell is found', acts: ['Ask {who} about the cat', 'To the lakeside', 'Feel along the shallows',
      'To the fishing-hut', 'Give {who} the bell'], after: /wears a brass bell/, left: /goes without its bell/ },
    lines: { tell: 'the lines are parted', acts: ['Ask {who} about the fishing', 'To the lakeside', 'Talk to the woman in the other boat',
      'Ask the woman in the other boat about the lines', 'Drive a stake', 'To the fishing-hut', 'Talk to {who}',
      'Tell {who} about the stake'], after: /I was too angry/, left: /waits for word of the fishing lines/ },
    // What turns the market's man is the brick his staging drew: of those there are, the scarf (OR-11110).
    tokens: { tell: 'the market\'s man found nobody', acts: ['Ask {who} what the market\'s man wants',
      'Talk to the market\'s man', 'Show the market\'s man the scarf'],
      after: /Lead tokens hang by the door/, left: /market's man still sits at/ },
    peat: { tell: 'the man in the peat is a stranger', acts: ['Ask {who} about the lamp in the window', 'Lift the sack', 'Tell {who} this man died'],
      after: /trench behind the hut is filled in/, left: /does not know who lies in the peat/ } };
  // The first of the seeds whose country has the story, near enough to a town to be heard of there, and who has it.
  static first(story: string): { seed: string; keeper: string; home: string } {
    for (const seed of this.seeds) {
      const region = WorldAssembler.region(seed, [0, 0]);
      const [keeper] = [...RegionElements.stories(region)].find(([, s]) => s.name === story) ?? [];
      const at = RegionElements.of(region).find(e => e.id === keeper);
      // They are at home: what they grew from.
      if (keeper && at && !at.home && RegionElements.town(region, at).town) { return { seed, keeper, home: keeper.replace(/_[a-z]+$/, '') }; }
    }
    throw new Error(`No country of the pool has the ${story}`);
  }
  // In the town, where whoever there has heard of the keeper is: they say so, unasked (OR-11113).
  static async inTown(t: Journey, keeper: string): Promise<string> {
    const { module, world } = t.session.campaign;
    const teller = world.related('bringsUp').find(r => r.args[1] === `region__${keeper}_told`)!.args[0]!;
    GeneratedWorld.put(t.session, world.one('at', teller)!.replace(/^region__/, ''));
    await t.play('Wait a while');
    return module.entities.find(e => e.id === teller)!.name.split(',')[0]!;
  }
  // Heard of in the nearest town, unasked, come to from the open country by the ways to it, asked, helped, and told of
  // there again, in the first country to have the story.
  static async helped(story: string, ways: string[], life = 'living out here'): Promise<void> {
    const { seed, keeper, home } = Wild.first(story), play = Wild.plays[story]!;
    const w = await WorldAssembler.assemble(seed, NodeBundleSource.shared, { origin: 'wanderer' });
    const s = await PlaySession.start(w.path, seed, w.source), t = Journey.of(s, true);
    // Most live over the edge of the hex the company begins in: an aim to go to them is held once the map is had
    // (OR-11254), and is the map's from then.
    MapHad.give(s.campaign);
    // (Its scenarios placed, a country may have moved the hut along its shore.)
    const { cell } = RegionElements.of(w.report.region).find(e => e.id === keeper)!;
    // What the town says of them is an aim, and on the map, with nothing of the story in the world yet (OR-8127).
    const told = `region__${keeper}_told`, name = s.campaign.module.entities.find(e => e.id === `region__${keeper}`)!.name;
    const who = name.split(',')[0]!;
    const knows = () => s.campaign.world.test(ModuleWriter.call('knows', s.campaign.playerActor!, told));
    const go = () => (ScreenModel.build(s.campaign).aims ?? []).filter(a => a.id === `region__${keeper}_go`).map(a => a.text);
    expect([knows(), go()]).toEqual([false, []]);
    const near = await Wild.inTown(t, keeper);
    // (One of them may know of two such: the second is said the day after the first.)
    if (!knows()) { await t.play('==day 2 12:00'); }
    expect([knows(), go().join(' ').includes(who)]).toEqual([true, true]);
    expect(t.latest).toContain(near);
    // (A small pleasure of the town may have come in, where they are told: OR-11379.)
    expect((EventDelta.of(s.campaign.history.at(-1)!).installed ?? []).filter(x => x.endsWith(story))).toEqual([]);
    GeneratedWorld.put(s, RegionTracts.id(cell));
    await t.play('Wait a while', ways[0]!);
    // The story is no part of the world until they come to it, and the command that comes there says it came in.
    // (With it comes the brick its staging drew for a socket, the staging's own name first: OR-11110.)
    const [came, ...held] = EventDelta.of(s.campaign.history.at(-1)!).installed!;
    expect([came!.endsWith(story), held.filter(x => !x.startsWith(came!))]).toEqual([true, []]);
    await t.play(...ways.slice(1));
    expect(s.campaign.world.one('at', 'party')).toBe(`region__${home}`);
    // Painted out of doors, by a painting its sky does not deny; and on the map as itself.
    const screen = ScreenModel.build(s.campaign);
    expect(Scenery.indoor(screen)).toBe(false);
    expect(PaintedSky.judge(screen).fault).toBeUndefined();
    expect(screen.region!.land!.marks.find(m => m.id === `region__${home}`)).toMatchObject({ sign: 'camp', state: 'visited' });
    // Asked by name, of the life there and of what is the matter.
    await t.play(`Talk to ${who}`, `Ask ${who} about ${life}`);
    const [ask, ...acts] = play.acts.map(a => a.replace('{who}', who));
    await t.play(ask!);
    // Walked away from, it is an aim of theirs, as a written one is (OR-10481), and there to come back to.
    GeneratedWorld.put(s, RegionTracts.id(cell));
    await t.play('Wait a while');
    expect(ScreenModel.build(s.campaign).aims?.map(a => a.text).join(' ')).toMatch(play.left);
    await t.play(...ways, ...acts);
    expect(`${t.latest} ${t.seen()}`).toMatch(play.after);
    // And the one who spoke of them is told how it ended, once, and says it no more.
    expect(await Wild.inTown(t, keeper)).toBe(near);
    expect([t.latest.includes(who), go()]).toEqual([false, []]);
    await t.play(`Talk to ${near}$`, `Tell ${near} ${play.tell}`);
    expect(t.offers(`Tell ${near} ${play.tell}`)).toBe(false);
  }
  // kite, or thorn where a cache is wanted: jade's assembled country no longer draws one (7 November), nor kite's
  // since the adventure branch's integration (12 November).
  static async start(seed = 'kite'): Promise<{ s: PlaySession; region: Region; meetings: Meeting[] }> {
    const w = await WorldAssembler.assemble(seed, NodeBundleSource.shared, { origin: 'wanderer', standing: [],
      party: [{ name: 'Wenna', raceId: 'human', classId: 'ranger' }] });
    const s = await PlaySession.start(w.path, seed, w.source);
    return { s, region: w.report.region, meetings: RegionMeetings.meetings(w.report.region) };
  }
  static knows(s: PlaySession, fact: string): boolean {
    return s.campaign.world.test(ModuleWriter.call('knows', s.campaign.playerActor!, `region__${fact}`));
  }
  static async said(s: PlaySession, name: RegExp): Promise<string> {
    const c = PlayerView.choices(s.campaign).find(x => name.test(x.choice.name));
    if (!c) { throw new Error(`Nothing to do like ${name}`); }
    const before = PlayerView.observe(s.campaign), event = await Played.leg(s, c.choice.id);
    const f = ActionFeedbackView.read(s.campaign, event, before);
    return [f.result, ...f.observations, ...f.events.map(e => e.text), ...f.immediate.map(l => l.text)].join(' ');
  }
  // What the page leads with here, and why.
  static led(s: PlaySession): [string, string][] {
    return Glanced.of(s).glance.acts.map(a => [a.command ?? a.choice, a.why]);
  }
  static seen(s: PlaySession): string { return PlayerView.observe(s.campaign).observations.map(o => o.text).join(' '); }
}

describe('the open country\'s meetings', () => {
  it('are a bounded few in each country, drawn by the land, one at the edge of each town\'s country', () => {
    for (const seed of ['kite', 'wren', 'a1']) {
      const region = WorldAssembler.region(seed, [0, 0]), land = RegionGeography.atlas(region).land;
      const meetings = RegionMeetings.meetings(region);
      expect(meetings.length).toBeGreaterThanOrEqual(10);
      expect(meetings.length).toBeLessThanOrEqual(RegionMeetings.most);
      expect(new Set(meetings.map(m => m.section.option)).size).toBeGreaterThanOrEqual(5);
      expect(RegionMeetings.meetings(region).map(m => `${m.cell}:${m.section.option}`))
        .toEqual(meetings.map(m => `${m.cell}:${m.section.option}`));
      for (const t of region.settlements.filter(x => x.cell !== undefined)) {
        expect(meetings.some(m => Terrain.distance(land, m.cell, t.cell!) <= 3)).toBe(true);
      }
      // Every lead names a site that is there, and a danger is away from the roads and towns.
      expect(meetings.filter(m => m.section.said.includes('lead')).every(m => m.lead)).toBe(true);
      const busy = [...RegionGeography.roads(region).flatMap(r => r.route.cells),
        ...region.settlements.map(t => t.cell!)];
      expect(meetings.filter(m => m.section.said.includes('danger'))
        .every(m => busy.every(c => Terrain.distance(land, c, m.cell) >= 2))).toBe(true);
      // Where a site's track goes off unseen, something is noticed there first (REV-02).
      const deep = region.sites.filter(w => w.zone && (w.part ?? 0) > 0 && !w.work?.great).length;
      const hints = RegionSites.lines(region).filter(l => / as sign when not knows\(party, w\d+_found\)/.test(l));
      expect([deep > 0, hints.length > 0]).toEqual([deep > 0, deep > 0]);
    }
  });
  it('lead on into the wild, keep a cache under its sign, and stop a journey the first time', async () => {
    const { s, region, meetings } = await Wild.start('thorn');
    // Tracks seen are a way toward the site they go to; followed, the way to it (REV-08).
    const tracks = meetings.find(m => m.section.option === 'tracks')!;
    GeneratedWorld.put(s, RegionTracts.id(tracks.cell));
    await Played.leg(s, 'wait');
    expect(Wild.knows(s, `wm${tracks.cell}_trail`)).toBe(true);
    for (let k = 0; k < 8 && !Wild.knows(s, `${tracks.lead!.site.id}_found`); k++) {
      await Wild.said(s, /^Follow the tracks/);
    }
    expect(Wild.knows(s, `${tracks.lead!.site.id}_found`)).toBe(true);
    // A cache: its sign first, then found by searching, then there to take.
    const cache = meetings.find(m => m.section.option === 'cache')!;
    GeneratedWorld.put(s, RegionTracts.id(cache.cell));
    await Played.leg(s, 'wait');
    expect(Wild.seen(s)).toContain('Three stones are set one on another');
    expect(Wild.led(s)).toContainEqual([`search(region__t${cache.cell})`, 'sign']);
    expect(await Wild.said(s, /^Search /)).toContain('a bundle done up in oilcloth');
    expect(PlayerView.choices(s.campaign).some(c => /pitched torch/.test(c.choice.name))).toBe(true);
    // Where nothing is hidden out of doors, no search is offered (the owner, 6 November: search where it finds).
    const land = RegionGeography.atlas(region).land, standing = new Set(RegionTracts.standing(region).map(x => x.cell));
    const plain = RegionTracts.cells(region).find(c => !standing.has(c)
      && meetings.every(m => Terrain.distance(land, m.cell, c) > 3))!;
    GeneratedWorld.put(s, RegionTracts.id(plain));
    await Played.leg(s, 'wait');
    expect(Wild.led(s).filter(([c]) => c.startsWith('search('))).toEqual([]);
    expect(PlayerView.choices(s.campaign).some(c => /^Search /.test(c.choice.name))).toBe(false);
    // Crossing the country past a meeting not yet come to, the journey notices it there, on the leg that comes to it:
    // it stops for one that asks something of the player, and tells one that does not (thorn's woundwort, its act no
    // more than the plant) with the leg and goes on (the owner's trust contracts, G).
    const other = meetings.find(m => !['tracks', 'cache'].includes(m.section.option) && !m.section.said.includes('danger'))!;
    const about = RegionTracts.neighbours(other.cell, land.width, land.height);
    const from = about[0]!, to = about.find(c => c !== from && !RegionTracts.neighbours(from, land.width, land.height)
      .includes(c))!;
    GeneratedWorld.put(s, RegionTracts.id(from));
    await Played.leg(s, 'wait');
    let weighty: boolean | undefined;
    const done = await Travel.go({ campaign: s.campaign, perform: async (c: string) => {
      const event = await Played.leg(s, c);
      if (s.campaign.world.one('at', 'party') === `region__t${other.cell}`) { weighty = Travel.weighty(s.campaign); }
      return event;
    } }, `region__t${to}`);
    const met = done.legs.find(l => l.command.endsWith(`,region__t${other.cell})`))!;
    expect(met).toBeDefined();
    expect(weighty ? [done.stopped, done.legs.at(-1)] : [met.passed, done.arrived])
      .toEqual(weighty ? ['Something is going on here', met] : ['Something is going on here', true]);
  }, 120000);
  // Kite come home as kin: the father went out by the bridge on the Brightbridge road. Out in the open country, with
  // no way to it known, the glance had led only with looking out; it leads with the step toward it (REV-08).
  it('leads a step toward the aim from the open country when no way to it is known', async () => {
    const g = await Glanced.country('kite');
    GeneratedWorld.put(g.s, 't100');
    const glance = await g.perform('wait');
    const step = glance.acts.find(a => a.why === 'toward')!;
    expect(g.screen.exits.find(e => e.id === step.choice)?.bearing).toBe('east');
  }, 120000);
});

// A lake in a generated country, somebody living by it, and something the matter (OR-10375): in three countries, one of
// each story, the first of a pool of seeds to have it; walked to from the open country by the lake, asked about, played
// to its end where it is found, and seen after.
describe('somebody living by a lake', () => {
  const hut = ['the lakeside of', 'the fishing-hut'];
  it('is come to, asked, and helped: the lamp', () => Wild.helped('lamp', hut), 30000);
  it('is come to, asked, and helped: the bell', () => Wild.helped('bell', hut), 30000);
  it('is come to, asked, and helped: the lines', () => Wild.helped('lines', hut), 30000);
  it('is come to, asked, and helped: the false tokens', () => Wild.helped('tokens', hut), 30000);
});

// Its second and fourth chains, a mill and a pinfold, are beside the first village (with the great house, below).
// The third, on a fen.
describe('somebody living at a turf-hut', () => {
  it('is come to, asked, and answered: the man in the peat',
    () => Wild.helped('peat', ['the turf-hut on'], 'cutting turf'), 30000);
});

describe('a great house near the first town', () => {
  it('is seen lit from the edge of the wild by a company that has been below, and gone to by its track', async () => {
    const { s, t, town, keeper } = await Park.start(), who = Park.name(s, keeper).split(',')[0]!;
    GeneratedWorld.put(s, `${town}_wood_edge`);
    await t.play('Wait until dark');
    expect([Park.knows(s, `${keeper}_told`), t.offers('To the gates of Undley House')]).toEqual([false, false]);
    Park.below(s, town);
    await t.play('Wait a while');
    expect(t.latest).toContain('a candle is lit in a window');
    expect(Park.knows(s, `${keeper}_told`)).toBe(true);
    expect((ScreenModel.build(s.campaign).aims ?? []).map(a => a.text).join(' ')).toContain(`Ask ${who} who is living at Undley House`);
    // It is no part of the world till its gates are come to.
    const house = () => s.campaign.module.entities.some(e => e.name === 'the forecourt of Undley House');
    expect(house()).toBe(false);
    await t.play('To the gates of Undley House');
    expect(house()).toBe(true);
    // The whole it has come into holds as one world: what is brought in on the way is not checked till a later joining.
    ModuleInstallations.check(s.campaign.module, s.campaign.world);
    await t.play(`Talk to ${who}`, `Ask ${who} about the lights`, 'Take your leave', 'Into Undley House', 'To the porch', 'To the great hall');
    expect(Floors.planned(ScreenModel.build(s.campaign))).toBe(true);
    // And back the way they came.
    await t.play('To the porch', 'To the forecourt', 'Out to the gates');
    expect(t.offers('To the edge of')).toBe(true);
  }, 60000);
  // The village keeps its troubles to itself till the company has been below (holdsTongue, OR-13406).
  it('is spoken of in the town by one of its people, once the company has been below', async () => {
    const { s, t, town, keeper } = await Park.start(), told = `region__${keeper}_told`;
    const teller = s.campaign.world.related('bringsUp').find(r => r.args[1] === told)!.args[0]!;
    GeneratedWorld.put(s, s.campaign.world.one('at', teller)!.replace(/^region__/, ''));
    await t.play('Wait a while');
    expect(Park.knows(s, `${keeper}_told`)).toBe(false);
    Park.below(s, town);
    await t.play('Wait a while', '==day 3 12:00');
    expect(Park.knows(s, `${keeper}_told`)).toBe(true);
  }, 60000);
  // The mill, the pinfold and the gates, which stand in the village's hex in every country with a village, and are one
  // another's (OR-14162): what is asked at one is answered at the next, and what was done is there to be seen after.
  it('has a mill and a pinfold for neighbours, each with a part in the others\' stories', async () => {
    const { s, t, town, keeper } = await Park.start(), name = (id: string) => Park.name(s, id).split(',')[0]!;
    const [porter, miller, pinder] = [name(keeper), name('home_mill_miller'), name('home_pinfold_pinder')];
    const told = ['home_mill_miller', 'home_pinfold_pinder'].map(x => `${x}_told`);
    Park.below(s, town);
    for (let day = 1; day < 9 && !told.every(f => Park.knows(s, f)); day++) {
      for (const who of ['merchant', 'priest']) {
        GeneratedWorld.put(s, s.campaign.world.one('at', `region__${town}_${who}`)!.replace(/^region__/, ''));
        await t.play(`==day ${day} 12:${who === 'priest' ? 30 : 10}`);
      }
    }
    expect(told.map(f => Park.knows(s, f))).toEqual([true, true]);
    const edge = () => { GeneratedWorld.put(s, `${town}_wood_edge`); return t.play('Wait a while'); };
    await edge(); await t.play('To the pinfold');
    await t.play('Ask the girl about the heifer', 'Ask the girl whose oats');
    await edge(); await t.play('To the gates of Undley House', `Talk to ${porter}`, `Ask ${porter} how a heifer came in`);
    expect(t.latest).toContain('A red heifer, at evening.');
    await edge(); await t.play('To the pinfold', 'Say that the gates were left open');
    expect(t.latest).toContain(`‘She was let in.’ ${pinder} rules a line`);
    await edge(); await t.play('To the mill');
    expect(t.seen()).toContain('A red heifer stands up to her knees in the race');
    await t.play(`Talk to ${miller}`, `Tell ${miller} the heifer is out`);
    expect(t.latest).toContain('I had nothing to put in my hand');
  }, 60000);
});

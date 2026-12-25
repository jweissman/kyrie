import { describe, expect, it } from 'bun:test';
import { Advancement } from '../../src/rules/advancement';
import { Tiny } from '../support/tiny';
import { Earned, ModuleWriter, type Surface } from 'kyr-lang';
import { TerminalMenus } from '../../src/cli/terminal-menus';
import { EngineHost } from '../../web/engine/engine-host';
import { Act } from '../../web/reader/stage/act';
import { ReaderApp } from '../../web/reader/reader-app';
import { Oracle, type OracleReport } from '../../src/presentation/oracle';
import type { Frame } from '../../src/creation/protocol';
import type { PlaySession } from '../../src/session/play-session';
import { CreatureFacts } from '../../src/campaign/creature-facts';
import { LastingTold } from '../../src/presentation/lasting-told';
import { CreatureStore } from '../../src/creature-store';
import type { CampaignActor } from '../../src/campaign/definition';
import type { RailLens } from '../../src/presentation/glance-types';

// Surfaces are earned (compactification, the owner, 26 November; OR-1240), the books by a find (the
// owner's playtest of 27 November, OR-1491): the engine writes earned(company, surface) for the player's company, and
// only asserts it. The map at the fourth level of whoever plays (map-earned); the encyclopedia once it has stood in a
// library; the journal once one of it has done the work of learning (a scribe); the lenses by a perk, and all of them
// after act I (OR-1880).
// The screen says what is earned (Screen.surfaces), and a save from before earning was said is brought up to date,
// not refused.
const rooms = 'Place yard "the yard" is room at 0, 0 outdoors. Place books "the reading room" is room at 1, 0. '
  + 'Passage door "the door" is door between yard and books. Initially Assert library(books). '
  + 'Company party "You" of 1 at yard.';
const earned = (t: Tiny) => t.world.related('earned', 'party').map(r => r.args[1]).sort();
describe('surfaces earned', () => {
  it('holds back every surface from a first-level company of no learning', async () => {
    const t = await Tiny.start(rooms, { party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior', level: 1,
      backgroundId: 'soldier' }] });
    expect(earned(t)).toEqual([]);
    expect(t.screen.surfaces).toEqual([]);
  });
  // The lenses once act I is over (the owner, 27 November, late, OR-1880: "they unfold after act I"), and early by a
  // perk; and the map of the land with them (the owner, 24 December; DR-409).
  // And the figures with them, the numbers behind the character page's words (the owner, 3 December: "a more advanced
  // version of the character sheet you get at act II along with the map"; OR-7410).
  it('earns nothing at the third level, and every lens, the map and the figures at the fourth', async () => {
    const third = await Tiny.start(rooms, { party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior', level: 3,
      backgroundId: 'soldier' }] });
    expect(third.screen.surfaces).toEqual([]);
    const t = await Tiny.start(rooms, { party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior', level: 4,
      backgroundId: 'soldier' }] });
    expect(t.screen.surfaces).toEqual([...Earned.lenses, 'the_map', 'the_figures']);
  });
  it('earns a perk\'s lens at the first: the haggler\'s people', async () => {
    const t = await Tiny.start(rooms, { party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior', level: 1,
      backgroundId: 'soldier', perk: 'haggler' }] });
    expect(t.screen.surfaces).toEqual(['lens_talk']);
  });
  it('says the map once, as the level it comes with is reached, and keeps it', async () => {
    const t = await Tiny.start(`${rooms} Initially Assert restful(yard). Initially Set quantity(party, rations) to 2.`,
      { party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior', level: 3, backgroundId: 'soldier' }] });
    expect(t.screen.surfaces).toEqual([]);
    // Enough learnt for the fourth level, which a night's rest brings (Advancement.train).
    const store = (t.campaign as unknown as { creatures: CreatureStore }).creatures, lease = store.acquire(['t__party_1']);
    lease.creatures[0]!.state.experience = Advancement.threshold(4);
    lease.commit(lease.creatures); lease.release();
    await t.perform(t.campaign.offered().find(o => (o.schema ?? o.id) === 'rest')!.id);
    // (OR-9746: the owner, granted the map, could not tell why.)
    const told = () => (t.leaf.exchange?.lines ?? []).map(l => l.text);
    expect(t.screen.surfaces).toContain('the_map');
    expect(told()).toContain(LastingTold.mapped);
    await t.perform('wait');
    expect(told()).not.toContain(LastingTold.mapped);
    expect(t.screen.surfaces).toContain('the_map');
  });
  it('earns the journal with a scribe among the company', async () => {
    const t = await Tiny.start(rooms, { party: [{ name: 'Odo', raceId: 'human', classId: 'mage', level: 1,
      backgroundId: 'scribe' }] });
    expect(t.screen.surfaces).toEqual(['the_journal']);
  });
  it('earns the encyclopedia in a library, and keeps it on leaving', async () => {
    const t = await Tiny.start(rooms, { party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior', level: 1,
      backgroundId: 'soldier' }] });
    await t.perform(t.screen.exits.find(e => e.destination.id === 't__books')!.acts[0]!.command!);
    expect(t.where()).toBe('t__books');
    expect(t.screen.surfaces).toEqual(['the_encyclopedia']);
    await t.perform(t.screen.exits.find(e => e.destination.id === 't__yard')!.acts[0]!.command!);
    expect(t.screen.surfaces).toEqual(['the_encyclopedia']);
  });
  it('reads a save that never said what was earned as stale, and refuses nothing', async () => {
    const t = await Tiny.start(rooms, { party: [{ name: 'Odo', raceId: 'human', classId: 'mage', level: 1,
      backgroundId: 'scribe' }] });
    const save = t.campaign.save(), before = t.world.apply(t.world.related('earned')
      .map(call => ({ kind: 'retract' as const, call: ModuleWriter.call(call.name, ...call.args) })));
    const actors = save.definition!.actors as CampaignActor[];
    const store = new CreatureStore(t.campaign.catalog, save.creatures);
    expect(CreatureFacts.saved(before, actors, store)).toBe('stale');
    expect(CreatureFacts.saved(t.world, actors, store)).toBe('same');
  });
  it('shows every surface in a world that keeps no earning', () => {
    expect(Earned.has(undefined, 'the_map')).toBe(true);
    expect(Earned.has([], 'lens_look')).toBe(false);
  });
});
// Every client alike: the terminal's keys for a lens and the map only once each is earned; P, the party's aside
// (DR-382), from the start.
describe('the terminal\'s keys, by what is earned', () => {
  it('offers no lens and no map before they are earned, and the lenses once they are', () => {
    const keys = (surfaces?: Surface[]) => Object.keys(TerminalMenus.scene({ first: [], all: [],
      ...surfaces ? { surfaces } : {} }).keys ?? {}).sort().join('');
    expect(keys([])).toBe('acops');
    expect(keys([...Earned.lenses])).toBe('acglopstw');
    expect(keys()).toBe('acglmopstw');
  });
  // With the engine's rail (OR-1880), the compass's G from the start, and the lenses it holds.
  it('offers the compass from the start, and a lens as the rail holds it', () => {
    const keys = (lenses: RailLens[]) => Object.keys(TerminalMenus.scene({ first: [], all: [], surfaces: [],
      rail: { fold: 'folded', lenses, tools: ['compass'], diamond: [], unfolded: false, drawn: true } }).keys ?? {})
      .sort().join('');
    expect(keys([])).toBe('acgops');
    expect(keys(['look'])).toBe('acglops');
  });
});
// The oracle's reach (OR-1245: "or accessible through oracle"): the report says what is earned and how to earn the
// rest; the engine's earn earns every surface at once, the stage a spec of an earned surface plays on.
describe('every surface, earned at once', () => {
  it('is the oracle\'s, by the engine\'s earn', async () => {
    const t = await Tiny.start(rooms, { party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior', level: 1,
      backgroundId: 'soldier' }] });
    const host = new EngineHost(() => undefined);
    (host as unknown as { session: PlaySession }).session = t.session;
    const frame = await host.handle({ kind: 'earn' }) as Frame;
    expect(frame.screen.surfaces).toEqual([...Earned.surfaces]);
    expect(frame.leaf.glance?.rail?.lenses).toEqual(['talk', 'look', 'wait', 'search']);
    expect(Oracle.text(await host.handle({ kind: 'about' }) as OracleReport))
      .toContain(`earned ${Earned.surfaces.join(', ')} · ?earned earns every one`);
    expect(Oracle.text({ build: { commit: 'c', stamp: 's' }, save: { checkpoint: 1, kept: 2 }, surfaces: [] }))
      .toContain('earned (nothing yet)');
  });
});
// One backstage page (OR-1244): the Book's pages are the company's and its pack's until the journal is earned; the
// notes and the story so far with it; and the map no view at all before it is earned (OR-1242).
describe('the Book, by what is earned', () => {
  const app = (surfaces?: Surface[]) => ({ state: { frame: { screen: surfaces ? { surfaces } : {} } } }) as never;
  it('is your character alone until the journal, and its notes and story with it', () => {
    expect(Act.pages(app([]))).toEqual(['company']);
    expect(Act.pages(app(['the_journal']))).toEqual(['company', 'journal', 'story']);
    expect(ReaderApp.earned('journal', { surfaces: [] } as never)).toBe('company');
    expect(ReaderApp.earned('map', { surfaces: [] } as never)).toBeUndefined();
    expect(ReaderApp.earned('map', { surfaces: ['the_map'] } as never)).toBe('map');
  });
});

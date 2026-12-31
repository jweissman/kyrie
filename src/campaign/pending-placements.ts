import type { BundleSource } from './bundle-source';
import type { Campaign } from './campaign';
import type { BundleRequest } from './module-bundle';
import { ModuleBundle } from './module-bundle';
import { OverlayBundleSource } from './overlay-bundle-source';
import { Crossing } from './crossing';
import { CampaignTick, type Happening } from './campaign-tick';
import { ActionTime } from '../time/action-time';
import { FictionalTime } from '../time/fictional-time';
import { EntityIndex, ModuleWriter, Spatial, type Call, type World } from 'kyr-lang';
import { Costs } from '../costs';
import { RegionIds } from '../region-ids';

// What a world's manifest offers to hold back (written by the world assembler for a placement whose scenario says it
// may wait: see unfit): the placement's modules and the word of it, in the world's order, and the files the world
// generated for them.
// word: it holds no one, only what someone of the world tells of a placement (a teller's word held apart from it).
// frame: it waits only through the first frame (see soon), never until neared: a first town's goings-on, which its
// scenario keeps installed from the first command on wherever the company begins (ScenarioManifest.lazy 'frame').
// due: the day its first hook in a first town may fire (ScenarioManifest.due, KitManifest.due), or 'neared', none
// (see Due): see PendingPlacement.due.
// settles: what it has settled that the rest of the world asks after while it waits (KitManifest.settles): it stands in
// the world from the start, as the world installed whole has it, so that what is not made yet is never taken for what
// is not there (an inn on a tolled road charging as if the road were open: OR-11295).
// kinds: the kinds of thing it will declare that someone already in the world is read by (a remedy, by whom it would
// relieve), so that a first act done before it is in leaves the record the world installed whole leaves (OR-13896).
export interface LazyUnit { id: string; modules: string[]; files?: string[]; word?: true; frame?: true; due?: Due;
  settles?: readonly Call[]; kinds?: readonly string[] }
// How long a placement nearer than `apart` is held past the first act: to the day its first hook may fire, or, where
// none of its rules is timed (the price on the raiders': each fires only where the company is),
// 'neared': no day, until a place it binds is where the company stands or where an act offered goes (OR-9513). A
// placement whose places the company has not come to holds no hook that can fire. A word, not Infinity, so that a game
// kept holds it as it is.
export type Due = number | 'neared';
// Whether a taking up is to be given up, asked between one module's install and the next (PendingPlacements.takeUp):
// waited for, since a host has to turn its loop to hear a press at all, and no install turns it.
// taking: the ids of what is being taken up.
export type Stop = (taking?: readonly string[]) => boolean | Promise<boolean>;
// A placement the world holds back until the company nears it: its requests as the world drew them apart (StoryCasts:
// so its people are named as they would have been), the places of the world it binds (its sites, its towns' rooms,
// the carriers of its word) by entity id, and the generated files it is read from, kept with the game so that a game
// opened again can take it up.
// soon: one that lies nearer than `apart`, held only through the first frame (see soon).
// due: one that lies nearer, whose scenario or kit says the day its first hook may fire (OR-9360, the owner's review of
// 21 December, item 5.4), or that it has none ('neared', OR-9513): held past the first act, and taken up between frames
// once that day nears or a place it binds is where the company stands or where an act offered goes, else after the
// command that brings either (see timed).
export interface PendingPlacement {
  id: string; requests: BundleRequest[]; places: string[]; files?: Record<string, string>; soon?: true; due?: Due;
  kinds?: readonly string[];
}

// The world's placements held back until first neared (lazy-provinces.md; SP-02): an s0 life began with fifteen stories
// four to seventeen hexes off installed whole, two seconds of its start and a third of the heap it kept, none of which
// it could reach. A placement is held back, as the world is assembled, when all it binds lies `apart` hexes or more
// from where the company begins and nothing installed imports it; it is taken up after the command that first brings
// the company `near` it (Frontier.expand), or as soon as something installed asks for it (a country beyond reading
// it, a herald), and parsed ahead while the company is `ahead` of it. Taken up, it is installed as at the world's
// start (its clock counted from the world's first morning, as the eager world counted it) and caught up, its rules run
// through the watches it waited (CampaignTick.caughtUp); the watch it was taken up at is recorded (the state's
// `neared`), so that a replay takes it up at the same step, and a game kept holds what it still holds back (the
// state's `held`). Whether a world holds back at all is its life's choice (Assembly.lazy, kept in its transcript as
// Drawn.lazy), never the environment's at replay.
export class PendingPlacements {
  static readonly apart = 2;
  static readonly near = 1;
  // Taken up between frames while the company is this near (see due), and parsed ahead from a hex further.
  static readonly taking = 2;
  static readonly ahead = 3;
  // What a world's manifest offers to hold back: its scenarios' placements (the manifest's own `lazy`) and its kits'
  // that say they may wait, and those who tell of the rest (Realised.lazy, OR-7850; design-lazy-activation.md), in the
  // world's order, by where each placement's first module stands among its modules.
  static offered(manifest: { modules: readonly BundleRequest[]; lazy?: readonly LazyUnit[];
    composition?: { lazy?: readonly LazyUnit[] } }): LazyUnit[] {
    const at = new Map(manifest.modules.map((r, i) => [r.id, i]));
    return [...manifest.lazy ?? [], ...manifest.composition?.lazy ?? []]
      .map(u => ({ u, i: at.get(u.modules[0]!) ?? -1 })).sort((a, b) => a.i - b.i).map(x => x.u);
  }
  // The units of the manifest held back from a world being assembled, its first module (the country) installed.
  // frame: those nearer held too, through the first frame (see soon), where the life asks it (Assembly.lazy 'frame').
  static async hold(campaign: Campaign, units: readonly LazyUnit[], modules: readonly BundleRequest[],
    at: { source: BundleSource; path: string; start?: string; frame?: boolean }): Promise<PendingPlacement[]> {
    const held = this.fit(campaign, units, modules, { start: at.start, ...at.frame ? { apart: 0 } : {} });
    const settled = held.flatMap(h => h.unit.settles ?? []);
    if (settled.length) { campaign.commitWorld(campaign.world.apply(settled.map(call => ({ kind: 'assert', call })))); }
    return Promise.all(held.map(async ({ unit, requests, places, far }) => ({ id: unit.id, places,
      ...unit.kinds?.length ? { kinds: unit.kinds } : {},
      ...this.isSoon({ unit, far }) ? unit.due !== undefined ? { due: unit.due } : { soon: true as const } : {},
      requests: requests.map(r => ({ ...r, bundle: this.kept(r.bundle, at.source) })),
      ...unit.files?.length ? { files: Object.fromEntries(await Promise.all(unit.files.map(async f => {
        const path = at.source.resolve(f, at.path);
        return [this.kept(path, at.source), await at.source.read(path)] as const;
      }))) } : {} })));
  }
  // Those that may wait, the world's first module (the country) installed, whether this life holds them back or not:
  // kept with the game (the state's `waits`), so that what is painted of them is the same in a world installed whole
  // and in one that takes them up late (Sittings; OR-8742). Not a word held apart, which has no one to paint. Those
  // nearer too where the life holds them through the first frame (frame): their people painted after everyone else,
  // so that no face the first frame shows changes as they are taken up, nor in a world made ahead with them taken up.
  // One that waits only through the first frame wherever it lies (LazyUnit.frame) is painted after all of these
  // (last): a story's people are taken up before it or after it, and their faces may not turn on which (OR-7850).
  // Unless it waits on past the first act (due: the price on the raiders), when it is painted as one that may wait.
  static mayWait(campaign: Campaign, units: readonly LazyUnit[], modules: readonly BundleRequest[],
    at: { start?: string; frame?: boolean }) {
    const waits = this.fit(campaign, units, modules, { start: at.start, ...at.frame ? { apart: 0 } : {} })
      .filter(h => !h.unit.word).map(h => ({ id: h.unit.id, modules: [...h.unit.modules],
        ...h.unit.frame && h.unit.due === undefined ? { last: true as const } : {} }));
    if (waits.length) { campaign.tickState.current.waits = waits; }
  }
  // Held only through the first frame, or to its day where it has one: one nearer than `apart`, or one that waits no
  // longer wherever it lies (frame).
  private static isSoon(h: { unit: LazyUnit; far: number }): boolean { return h.far < this.apart || !!h.unit.frame; }
  static waits(campaign: Campaign): readonly { id: string; modules: string[]; last?: true }[] {
    return campaign.tickState.current.waits ?? [];
  }
  // Each unit whose places all lie `apart` hexes or more from where the company begins, and that nothing else imports.
  private static fit(campaign: Campaign, units: readonly LazyUnit[], modules: readonly BundleRequest[],
    at: { start?: string; apart?: number }) {
    const start = at.start ?? campaign.world.one('at', 'party') ?? '', apart = at.apart ?? this.apart;
    const byId = new Map(modules.map(r => [r.id, r]));
    let held = units.flatMap(u => {
      // One that waits only through the first frame, only where the life holds through it (apart 0: see hold).
      if (u.frame && apart > 0) { return []; }
      const requests = u.modules.flatMap(id => byId.get(id) ?? []);
      if (requests.length !== u.modules.length) { return []; }
      const places = this.places(campaign, requests);
      const far = Crossing.hexes(campaign.module, start, places);
      return far !== undefined && far >= apart ? [{ unit: u, requests, places, far }] : [];
    });
    // Nothing installed may import what is held back (an origin's kin, the drover's oxen at the den).
    for (;;) {
      const ids = new Set(held.flatMap(h => h.unit.modules));
      const imported = new Set(modules.filter(r => !ids.has(r.id))
        .flatMap(r => Object.values(r.imports ?? {}).map(v => v.split('.')[0]!)));
      const kept = held.filter(h => !h.unit.modules.some(id => imported.has(id)));
      if (kept.length === held.length) { break; }
      held = kept;
    }
    return held;
  }
  // After each command: those the company now stands near, or has had a place of shown it (see revealed), taken up;
  // what they say in the watch they are taken up in is told with the command (see heard).
  static async nearing(campaign: Campaign, source: BundleSource): Promise<string[]> {
    const due = [...new Set([...this.within(campaign, this.near), ...this.revealed(campaign),
      ...this.timed(campaign, [], 0), ...this.come(campaign)])];
    const said: Happening[] = [...this.aheadSaid.get(campaign) ?? []];
    this.aheadSaid.delete(campaign);
    said.push(...await this.take(campaign, due, source));
    this.heard(campaign, said);
    return due.map(p => p.id);
  }
  // Those the company stands within `taking` of, by id in the world's order, to take up between frames (OR-6680): by
  // the session's own step (PlaySession: take-up:<ids>), which a replay plays where it stands, so that the command
  // that comes near them finds them in the world, as the world installed whole had them, and pays nothing for them.
  // A client that takes nothing up between frames (a transcript kept before, a runner) takes them up after the
  // command that comes near, as before (nearing).
  // And those near a place one act could bring the company to (toward: a walk about the town, a journey offered, the
  // way bound for): a journey is one command, with no frame between its legs, and comes near what lies by its end
  // (a1's way to the tower, a walk of three hexes, had taken three up as it came).
  static due(campaign: Campaign, toward: readonly string[] = []): string[] {
    const near = new Set(this.within(campaign, this.taking).map(p => p.id));
    for (const to of new Set(toward)) {
      for (const p of this.held(campaign)) {
        const hexes = near.has(p.id) || p.due !== undefined ? undefined : Crossing.hexes(campaign.module, to, p.places);
        if (hexes !== undefined && hexes <= this.near) { near.add(p.id); }
      }
    }
    for (const p of this.timed(campaign, toward, this.dueAhead)) { near.add(p.id); }
    return this.held(campaign).filter(p => near.has(p.id)).map(p => p.id);
  }
  // These taken up, as nearing takes them up; what they say in the watch they are taken up in, for the next command to
  // tell (heard).
  // stop: asked between one module's install and the next; where it says so, the taking up is given up (Stopped),
  // for its session to put the world back as it was (a command pressed meanwhile goes first: EngineTakeUp).
  static async takeUp(campaign: Campaign, ids: readonly string[], source: BundleSource,
    stop?: Stop): Promise<Happening[]> {
    const want = new Set(ids), said = await this.take(campaign, this.held(campaign).filter(x => want.has(x.id)), source,
      stop);
    // Told with the next command, as it nears (see nearing).
    this.aheadSaid.set(campaign, [...this.aheadSaid.get(campaign) ?? [], ...said]);
    return said;
  }
  // What was taken up between frames said, until the next command tells it.
  private static readonly aheadSaid = new WeakMap<Campaign, Happening[]>();
  static readonly stopped = 'Taking up what the world held back was given up for a command';
  private static async asked(this: void, stop?: Stop): Promise<void> {
    if (await stop?.()) { throw new Error(PendingPlacements.stopped); }
  }
  // What the placements taken up after a command said in its watch, kept with the command's result while it is open
  // and told with it (CommandResult.keep), as the world installed whole told it in that command's own: a story come
  // into by one step from two hexes off, the ringer's nod on his green. After the words of rules the step already had,
  // and before what was seen.
  static heard(campaign: Campaign, said: readonly Happening[]) {
    const result = campaign.result;
    if (!result || !said.length) { return; }
    const rules = new Set((campaign.module.rules ?? []).map(r => r.id)), seen = result.kept.perceptions ?? [];
    const at = seen.findIndex(x => !rules.has(x.id.split('@')[0]!)), cut = at < 0 ? seen.length : at;
    result.keep({ ...result.kept, perceptions: [...seen.slice(0, cut), ...said, ...seen.slice(cut)] });
  }
  // Those within reach parsed ahead, while the player reads (see Frontier.prepare): taking one up then pays its join.
  static async prepare(campaign: Campaign, source: BundleSource, left?: () => boolean): Promise<void> {
    for (const p of this.within(campaign, this.ahead)) {
      const from = this.source(p, source);
      for (const r of p.requests) {
        await ModuleBundle.prepare(campaign.vocabulary, this.found(r.bundle, source), from, left);
      }
    }
  }
  // What a world holds back, and what it has taken up and when.
  static held(campaign: Campaign): readonly PendingPlacement[] { return campaign.tickState.current.held ?? []; }
  // Those held only through the first frame (OR-7850): every placement offered to wait that lies nearer than `apart`,
  // held so that the first frame pays for none of them, and taken up between frames, as the page's host takes up what
  // is due (EngineTakeUp), or before the first command where nothing was taken up between (PlaySession): in either,
  // in the world's order and as the world installed whole had them at its start (JoinOrder), nothing caught up.
  // due: these too, of those held to their day, where they are due already.
  static soon(campaign: Campaign, due: readonly string[] = []): string[] {
    return this.held(campaign).filter(p => p.soon || due.includes(p.id)).map(p => p.id);
  }
  // How long into a life an act may still be done before all that is held through the first frame is in (needs).
  static readonly early = 60;
  // What each act offered needs taken up before it, by the act's id (OR-9363, OR-7850): of what is held through the
  // first frame or to its day, that which binds the place the company stands in or the one the act goes to. What an act
  // over within the life's first hour comes to is told the same with the rest or without, and the rest is caught up
  // after it, as one taken up late is. No act that takes longer has an entry, and none has once the hour is out: it
  // waits for all (who travels the roads by dark is not whom the town would have had). A company one way off a green
  // had waited one to three seconds for every story near before its first step, though none of them was on that green.
  static needs(campaign: Campaign): Map<string, readonly string[]> {
    const w = campaign.world, left = this.early - campaign.tickState.current.elapsed * FictionalTime.minutesPerTick;
    if (left <= 0 || !this.held(campaign).some(p => p.soon)) { return new Map(); }
    const at = new Map<string, readonly string[]>();
    return new Map(campaign.offered().filter(a => ActionTime.minutes(a, w) <= left).map(a => {
      const to = Crossing.whither(a) ?? '', ids = at.get(to) ?? this.wanted(campaign, to);
      at.set(to, ids);
      return [a.id, ids];
    }));
  }
  // What an act that needs none takes up all the same, where it is pressed at once upon the last: the fewest that
  // another act offered with it needs, all of them, where they are no more than three. Kite's green asks for six
  // placements and its inn for three, and the press between them, which asks for none, had left the inn's to be waited
  // for at its door, three times what that press had cost in a world made whole at the first (OR-13897).
  // Never some of them: most of what a batch costs, it costs however few are in it. Of kite's inn, all three with the
  // press before cost it 1.2 s and the door 0.2; two of them 1.0 and 0.8; none 0.1 and 1.3. Two had been the most,
  // until an abbey was told of at that inn as well (OR-13910). Nor four: s0's second press, quick as it is, would wait
  // 0.6 s for four that most who press there never come to.
  static along = 3;
  static alongside(needs: Iterable<readonly string[]>): readonly string[] {
    const few = [...needs].filter(ids => ids.length > 0 && ids.length <= this.along);
    return few.sort((a, b) => a.length - b.length)[0] ?? [];
  }
  // All of them for an adventure's way in and its own rooms, and where one of those painted last is among them: their
  // people are painted from what everyone else has left, and the lad down the golden walk's adit had changed face as
  // the town's came.
  private static wanted(campaign: Campaign, to: string): readonly string[] {
    const held = this.held(campaign).filter(p => p.soon || p.due !== undefined), toward = to ? [to] : [];
    const here = campaign.world.one('at', campaign.playerActor ?? 'party') ?? '', waits = this.waits(campaign);
    const near = new Set([...this.among(campaign, held, [here, ...toward].flatMap(x => [x, ...this.told(campaign, x)])),
      ...this.timed(campaign, toward, 0)]);
    const last = new Set(waits.flatMap(u => u.last ? [u.id] : [])), { byId } = EntityIndex.of(campaign.module.entities);
    const adventure = RegionIds.gate(to) || RegionIds.province(to, id => byId.has(id));
    return adventure || [...near].some(p => last.has(p.id)) ? this.soon(campaign, this.dueNow(campaign))
      : held.filter(p => near.has(p)).map(p => p.id);
  }
  // What is told in a place turns on, by name. Not what stands in the world from its start whoever holds it (settled):
  // the inn of a town grumbles of whoever tolls the road out of it, and every other going-on of that road had been made
  // for its door.
  private static readonly settled: ReadonlySet<string> = new Set(['tolls']);
  private static told({ module }: Campaign, place: string): string[] {
    const names: string[] = [], { settled } = PendingPlacements;
    for (const { when } of module.observations?.filter(o => o.place === place) ?? []) {
      if (!when) { continue; }
      ModuleWriter.conditionCalls(when, call => {
        for (const name of settled.has(call.name) ? [] : call.args) { names.push(name); }
        return call;
      });
    }
    return names;
  }
  // These in the two parts they are taken up in while the player may press (OR-7850): what an act offered here needs,
  // and the rest, which no press made here waits for. Not one by one: each part is projected and settled once, and nine
  // parts had cost more than half as much again as one.
  static parts(campaign: Campaign, ids: readonly string[]): string[][] {
    const wanted = new Set([...this.needs(campaign).values()].flat());
    return [ids.filter(id => wanted.has(id)), ids.filter(id => !wanted.has(id))].filter(x => x.length);
  }
  // What waited through the first frame and has not been taken up since, all of it, where an act done before it has
  // brought the company among it by some way of its own (a cart ridden, a hand taken).
  private static come(campaign: Campaign): PendingPlacement[] {
    const soon = this.held(campaign).filter(p => p.soon), w = campaign.world;
    return this.among(campaign, soon, [w.one('at', campaign.playerActor ?? 'party') ?? '']).length ? soon : [];
  }
  // Those the first frame reads taken up before it is told (OR-7850): where the company begins among some, they and any
  // that lie where a way offered there goes, in the world's order and as the world installed whole had them at its
  // start; the rest wait for the frames after. Where it begins among none, none, whatever lies a way off: a way's row
  // and its mark are told of the place's own record, whoever stands there not yet met, and all that had read more was
  // the town's plan, set out again round each going-on (PlanPlaces). Six to nine stories had been made for it before
  // the first page of a company one way off a green, two or three seconds of it. Among some, those a way off are made
  // with them all the same: two batches cost a press at once more than one (OR-9363).
  static async framed(campaign: Campaign, source: BundleSource): Promise<void> {
    const soon = this.held(campaign).filter(p => p.soon || p.due !== undefined);
    const here = campaign.world.one('at', campaign.playerActor ?? 'party') ?? '';
    if (!soon.some(p => p.places.includes(here))) { return; }
    const read = new Set([here, ...campaign.offered().flatMap(a => Crossing.whither(a) ?? [])]);
    await this.take(campaign, soon.filter(p => p.places.some(x => read.has(x))), source);
  }
  static neared(campaign: Campaign): readonly { id: string; at: number }[] {
    return campaign.tickState.current.neared ?? [];
  }
  // As a world is assembled, what it holds back (CampaignAssembly).
  static keep(campaign: Campaign, held: PendingPlacement[]) {
    if (held.length) { campaign.tickState.current.held = held; }
  }
  // The kinds of thing what it holds back will declare (LazyUnit.kinds), declared once every other module is in: each
  // is set at the slot of the module that declares it as that one is taken up (JoinOrder.firsts).
  static declared(campaign: Campaign) {
    const { byId } = EntityIndex.of(campaign.module.entities), { catalog } = campaign;
    const kinds = new Set(this.held(campaign).flatMap(p => p.kinds ?? []).filter(k => !byId.has(k)));
    if (!kinds.size) { return; }
    campaign.commitWorld(campaign.world.introduce([...kinds]
      .map(id => ({ id, type: 'itemkind', name: catalog.get(id).name }))));
  }
  // Before a module is installed: anything held back that it imports, or that holds one of these modules.
  static async needed(campaign: Campaign, ids: readonly string[], source: BundleSource): Promise<void> {
    const want = new Set(ids);
    await this.take(campaign, this.held(campaign).filter(x => x.requests.some(r => want.has(r.id))), source);
  }
  static async before(campaign: Campaign, request: BundleRequest, source: BundleSource): Promise<void> {
    if (!this.held(campaign).length) { return; }
    await this.needed(campaign, Object.values(request.imports ?? {}).map(v => v.split('.')[0]!), source);
  }
  // Their modules installed in the world's order, as at the world's start, each where the world installed whole holds
  // it (JoinOrder), and the watch each was taken up at recorded; everyone projected and the world settled once, as the
  // last is in (each placement's last had projected everyone again: five taken up at once, five projections, OR-7850);
  // then each caught up, the names the world held standing where they stood (World.placed: the clock wound back).
  private static async take(campaign: Campaign, ps: readonly PendingPlacement[], source: BundleSource,
    stop?: Stop): Promise<Happening[]> {
    const current = campaign.tickState.current, ids = new Set(ps.map(p => p.id));
    const taking = current.held?.filter(x => ids.has(x.id)) ?? [];
    if (!taking.length) { return []; }
    return Costs.timed('taken up', () => this.making(campaign, taking, source, stop));
  }
  private static async making(campaign: Campaign, taking: readonly PendingPlacement[], source: BundleSource,
    stop?: Stop): Promise<Happening[]> {
    const current = campaign.tickState.current, ids = new Set(taking.map(p => p.id)), stood = campaign.world;
    current.held = current.held!.filter(x => !ids.has(x.id));
    current.neared = [...current.neared ?? [], ...taking.map(p => ({ id: p.id, at: current.elapsed }))];
    const requests = taking.flatMap(p => [this.source(p, source)].flatMap(from => p.requests.map(r => ({ r, from }))));
    // Asked before each module, and before each part of what the last is followed by: everyone projected, the world
    // settled, and the watches these waited run through, which had been one turn of the loop, 220 to 290 ms (OR-9363).
    const asked = PendingPlacements.asked.bind(undefined, stop);
    for (const [i, { r, from }] of requests.entries()) {
      await asked();
      await this.before(campaign, r, source);
      await campaign.install({ ...r, bundle: this.found(r.bundle, source), begun: 0 }, from, false,
        i === requests.length - 1 && asked);
    }
    await asked();
    const before = campaign.world, said = Costs.time('caught up',
      () => taking.flatMap(p => this.caughtUp(campaign, p.requests.map(r => r.id), stood)));
    campaign.commitWorld(Costs.time('names placed', () => campaign.world.placed(before)));
    return said;
  }
  // Its own rules run through the watches it waited (see CampaignTick.caughtUp), and the shared rules with them; and
  // its own people acting through them as they would have, by their planner (OR-1822). stood: the world before any of
  // those taken up with it had joined.
  private static caughtUp(campaign: Campaign, modules: readonly string[], stood: World): Happening[] {
    const own = modules.map(id => `${id}__`), rules = campaign.module.rules ?? [];
    const mine = rules.filter(r => own.some(p => r.id.startsWith(p))), theirs = new Set(mine);
    const shared = rules.filter(r => !r.id.includes('__') || theirs.has(r));
    const actors = new Set(campaign.installations.filter(m => modules.includes(m.id)).flatMap(m => m.actors));
    return campaign.within(() => CampaignTick.caughtUp(campaign, mine, campaign.readout,
      { shared, actors, stood }));
  }
  // Why modules, installed, could not wait unneared (none, if they can): someone of theirs acts on goals that ask after
  // the company (where it stands, what it holds, what it has done), which a catch-up run where the company was not
  // cannot answer as the world installed whole did (their people acting on goals of their own are caught up by their
  // planner: the brood's Garth); a pressure falls due by the clock; or a rule of theirs says what it says wherever the
  // company is (the arcology's winches, heard from the first inn), which a world holding them back would not say. Read
  // of a world they are installed in (test/more-countries holds every scenario marked lazy to it).
  static unfit(campaign: Campaign, modules: readonly string[]): string[] {
    const own = modules.map(id => `${id}__`), rules = campaign.module.rules ?? [];
    const installed = campaign.installations.filter(m => modules.includes(m.id));
    const acting = new Set(installed.flatMap(m => m.actors)), asks = CampaignTick.asksCompany.bind(CampaignTick);
    return [...campaign.actors.filter(a => acting.has(a.id) && a.goals.some(g => asks(campaign.module, g.when)
      || asks(campaign.module, g.target) || (g.urgent && asks(campaign.module, g.urgent.when))))
      .map(a => `${a.id} acts on the company`),
    ...installed.flatMap(m => m.pressures.map(p => `${p} falls due`)),
    ...rules.filter(r => own.some(p => r.id.startsWith(p)) && CampaignTick.heardAnywhere(campaign.module, r))
      .map(r => `${r.id} is heard anywhere`)];
  }
  // Those held back a place of which (or of what holds it: the town of a green) an earned instrument has shown the
  // company: seen from a height, a lookout climbed, or read in something, a map (a fact it witnessed or read that leads
  // there: leadsTo), as the knowledge door has it (horizons-plan.md's invariant 5: what is known must be generated).
  // Taken up then, what the instrument shows of it is drawn from what is installed, not from a guess (OR-1822).
  private static readonly shown = ['witnessed', 'readIn'];
  private static revealed(campaign: Campaign): PendingPlacement[] {
    const held = this.held(campaign), w = campaign.world, party = campaign.playerActor;
    if (!held.length || !party || !w.relates('leadsTo')) { return []; }
    const facts = new Set(this.shown.filter(n => w.relates(n)).flatMap(n => w.related(n, party).map(r => r.args[1]!)));
    const places = new Set(facts.size ? w.related('leadsTo').filter(r => facts.has(r.args[0]!)).map(r => r.args[1]!) : []);
    if (!places.size) { return []; }
    const byId = EntityIndex.of(campaign.module.entities).byId;
    return held.filter(p => p.places.some(x => Spatial.ancestry(byId, x).some(e => places.has(e.id))));
  }
  // Its paths are kept by their identity in the installation where the source gives one (data/situations/den/…, the
  // world's own world-a1/…), so that a game kept holds no path of the machine it was played on, and found again where
  // it is taken up.
  private static kept(path: string, source: BundleSource): string { return source.identity?.(path) ?? path; }
  private static found(path: string, source: BundleSource): string {
    return path.startsWith('/') ? path : source.resolve(path);
  }
  private static source(p: PendingPlacement, source: BundleSource): BundleSource {
    return p.files ? new OverlayBundleSource(source, Object.fromEntries(Object.entries(p.files)
      .map(([path, text]) => [this.found(path, source), text]))) : source;
  }
  // Those held back whose places lie within so many hexes of where the company stands, in the world's order. Not those
  // held to their day, nor those that waited through the first frame, which are taken up by where they stand (timed,
  // come): only parsed ahead with the rest.
  private static within(campaign: Campaign, hexes: number): PendingPlacement[] {
    const held = this.held(campaign), here = campaign.world.one('at', 'party') ?? '';
    return held.filter(p => ((p.due === undefined && !p.soon) || hexes >= this.ahead)
      && (Crossing.hexes(campaign.module, here, p.places) ?? Infinity) <= hexes);
  }
  // Those held to the day their first hook may fire (PendingPlacement.due), taken up now: the day, where it has one,
  // is within `ahead` watches of the clock, or a place each binds (or where one it binds stands: the first town's
  // innkeeper) is where the company stands or one of `toward` (where an act offered goes). Between frames six hours
  // ahead (dueAhead); after a command, as it stands (nearing).
  static readonly dueAhead = 36;
  // Those held to their day that are due now, as between frames (dueAhead), an act offered here going to them among
  // them: taken up by the session's own step before the next, where nothing took them up between (the runner, the
  // terminal), as the page's host takes them up.
  static dueNow(campaign: Campaign): string[] {
    if (!this.held(campaign).some(p => p.due !== undefined)) { return []; }
    const toward = campaign.offered().flatMap(a => Crossing.whither(a) ?? []);
    return this.timed(campaign, toward, this.dueAhead).map(p => p.id);
  }
  private static timed(campaign: Campaign, toward: readonly string[], ahead: number): PendingPlacement[] {
    const held = this.held(campaign).filter(p => p.due !== undefined);
    if (!held.length) { return []; }
    const w = campaign.world, now = campaign.tickState.current.elapsed;
    const here = w.one('at', campaign.playerActor ?? 'party') ?? w.one('at', 'party') ?? '';
    const read = new Set(this.among(campaign, held, [here, ...toward]));
    return held.filter(p => read.has(p) || (p.due !== 'neared' && now + ahead >= this.begins(p.due!)));
  }
  // Those of them that bind one of these places, or someone who stands in one (the first town's innkeeper); the
  // company itself, which every one binds, aside.
  private static among(campaign: Campaign, ps: readonly PendingPlacement[], places: readonly string[])
    : PendingPlacement[] {
    const w = campaign.world, company = new Set(['party', campaign.playerActor ?? 'party']), read = new Set(places);
    return ps.filter(p => p.places.some(x => !company.has(x) && (read.has(x) || read.has(w.one('at', x) ?? ''))));
  }
  // The watch the day begins at (FictionalTime: the clock's first watch is 8 a.m. on day 1).
  private static begins(day: number): number {
    return Math.max(0, ((day - 1) * 1440 - 8 * 60) / FictionalTime.minutesPerTick);
  }
  // The places of the world a placement's requests import, by entity id: what each import of an installed module
  // names (the country's rooms and sites), not one of its own.
  private static places(campaign: Campaign, requests: readonly BundleRequest[]): string[] {
    const own = new Set(requests.map(r => r.id)), installed = new Map(campaign.installations.map(m => [m.id, m]));
    return [...new Set(requests.flatMap(r => Object.values(r.imports ?? {}).flatMap(v => {
      const [module, name] = v.split('.') as [string, string];
      const id = own.has(module) ? undefined : installed.get(module)?.exports[name];
      return id ? [id] : [];
    })))];
  }
}

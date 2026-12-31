import type { SessionCheckpoint } from '../../src/session/play-session';
import type { CampaignSave } from '../../src/campaign/campaign-types';
import type { Call, Entity, WorldState, World } from 'kyr-lang';
import type { Entry, Leaf, SaveSummary } from '../../src/creation/protocol';
import type { Screen } from '../../src/presentation/screen-types';
import type { Campaign } from '../../src/campaign/campaign';
import { FictionalTime } from '../../src/time/fictional-time';
import { BuildStamp } from '../../src/session/build-stamp';
import { SaveCodec } from './save-codec';
import { KeptShape } from '../../src/kept/kept-shape';

// A game as the browser keeps it. What the company has done and where it stands changes with every command and is
// kept after each; the world it does it in (the compiled module, the campaign's definition, and every fact as it stood
// when that world was first kept) changes only when the country grows (a march crossed, a country beyond drawn), and
// is kept once, under a key made from its contents. The state names the world it belongs to, and holds only what
// differs from it. A save file taken elsewhere is still the whole game in one.
export interface WorldPart { module: CampaignSave['module']; definition?: CampaignSave['definition']; base?: Call[] }
// What differs from the facts a world was kept with, in the order the world holds them: the kept facts the world still
// holds untouched stay where they were; every fact asserted since follows, in the order it was asserted. So a world
// put back together holds its facts in exactly the order it did (an order rules can see).
// With the order the world held its relations in (names): a relation emptied of the facts it was kept with, and held
// again, stood where it had (the architecture review's A11).
export interface Facts { removed: number[]; tail: Call[]; measures: WorldState['measures']; names?: string[] }
type State = CampaignSave['state'];
export interface KeptState {
  version: 2; world: string; log?: Entry[];
  // Where the company had set out for and not yet come to (see EngineHost.bound).
  bound?: string;
  // The build that kept it (BuildStamp): a game kept by another build is checked as it is opened, not trusted.
  build?: string;
  // Which life it is of, for what was noted after it (LifeNotes).
  life?: string;
  checkpoint: Omit<SessionCheckpoint, 'save'> & {
    // introduced: who and what came into the world in play since it was kept (KeptGame.grown), its module's last.
    save: Omit<CampaignSave, 'module' | 'definition' | 'state'> & { state: Omit<State, 'world'>; facts: Facts;
      introduced?: Entity[] } };
}
// A save file: what it holds, and the build that made it.
export interface Whole { checkpoint: SessionCheckpoint; log?: Entry[]; bound?: string; build?: string }
// A world as the host holds it while it plays: its part, its key, where each of its facts stood, and how each relation
// last differed from it (see `differLive`).
// shape: how long the module's lists were when it was keyed (see KeptGame.shape).
export interface Keyed {
  key: string; part: WorldPart; index: Map<string, number>; relations?: Relations; shape?: string;
}
interface Relation { list: readonly Call[]; removed: number[]; tail: Call[] }
interface Relations { positions: Map<string, number[]>; by: Map<string, Relation> }

export class KeptGame {
  static keyed(checkpoint: SessionCheckpoint): Keyed & { text: string } {
    const save = checkpoint.save, base = save.state.world.relations;
    const part: WorldPart = { module: save.module, ...save.definition ? { definition: save.definition } : {}, base };
    const text = JSON.stringify(part);
    return { key: this.key(text), part, index: this.index(base), text, shape: this.shape(save.module) };
  }
  // The world a game was opened with, as the host holds it: kept already, by the same key, its lists those of the
  // module the campaign now holds, less who and what came into it in play (the state's to keep). With no shape said, it
  // was taken for another, and written and posted whole again after the first act of every game taken up (OR-10494).
  static taken(key: string, part: WorldPart, live: CampaignSave): Keyed {
    const { entities } = part.module, now = live.module;
    const module = now.entities.length === entities.length ? now
      : { ...now, entities: now.entities.slice(0, entities.length) };
    return { key, part: { ...part, module, ...live.definition ? { definition: live.definition } : {} },
      index: this.index(part.base ?? []), shape: this.shape(module) };
  }
  // Whether a world kept is still the module played in: the same module, or with who and what has come into it in play
  // since (a thing given: World.introduce), which the state keeps (split) and puts back (join). Kept without them, the
  // world opened again had no such thing, and the game would not open ("Inconsistent saved creature facts", once Bask
  // gave the corn-store key: Mission 19's play); kept whole again for each, a key given had written all of it.
  // The same module is the same parts: a save hands it over as a copy without its semantic records (the compiler's,
  // never kept: SemanticRecords.unwritten), made afresh at every save, whose every other part is the module's own. Read
  // by the copy's identity, every world was kept again after every act, the whole of it, a megabyte and a half packed
  // and written into the browser (OR-1150: "Ask … for news" took seconds).
  static still(world: Keyed, checkpoint: SessionCheckpoint): boolean {
    const { module, definition } = checkpoint.save;
    return world.part.definition === definition && world.shape === this.shape(world.part.module)
      && !!KeptGame.grown(world.part.module, module);
  }
  // What the module played in declares that the one kept does not, where it is that one with more come into it in play
  // and nothing else: none, where it is the same. An installation makes others of its lists anew besides.
  static grown(kept: CampaignSave['module'], now: CampaignSave['module']): Entity[] | undefined {
    if (kept === now) { return []; }
    const was = kept as unknown as Record<string, unknown>, is = now as unknown as Record<string, unknown>;
    const keys = KeptGame.parts(kept);
    if (keys.length !== KeptGame.parts(now).length || !keys.every(k => k === 'entities' || was[k] === is[k])) {
      return undefined;
    }
    if (kept.entities === now.entities) { return []; }
    return kept.entities.every((e, i) => e === now.entities[i]) ? now.entities.slice(kept.entities.length) : undefined;
  }
  private static parts(module: object): string[] { return Object.keys(module).filter(k => k !== 'semantic'); }
  static shape(module: CampaignSave['module']): string {
    return [module.entities.length, module.relations.length, module.measures.length, module.actions.length].join(':');
  }
  static index(base: Call[]): Map<string, number> { return new Map(base.map((c, i) => [this.fact(c), i])); }
  // A checkpoint as kept: its state, with the world's key, and its facts as they differ from the world's.
  // Given the world the checkpoint was taken of (live), its facts are read from it relation by relation.
  static split(checkpoint: SessionCheckpoint, world: Keyed, log: Entry[], live?: World): KeptState {
    const save = checkpoint.save, { world: facts, ...state } = save.state;
    const introduced = this.grown(world.part.module, save.module) ?? [];
    return { version: 2, world: world.key, build: BuildStamp.current, log, checkpoint: { ...checkpoint, save: {
      version: save.version,
      ...save.actionFormat ? { actionFormat: save.actionFormat } : {}, ...save.schemas ? { schemas: save.schemas } : {},
      state, creatures: save.creatures,
      events: save.events, encounter: save.encounter, observations: save.observations,
      ...save.joins ? { joins: save.joins } : {}, ...introduced.length ? { introduced } : {},
      facts: live ? this.differLive(live, facts.measures, world) : this.differ(facts, world) } } };
  }
  // Its relations gone through once, ahead of the split that asks them.
  static differing(world: Keyed, live: World): void { this.differLive(live, [], world); }
  // The same, from the world itself. A relation it still shares with the last world kept (the same list of facts: a
  // world shares a relation with the world it was forked from until it writes it) differs as it did then, so only
  // the relations written since are gone through, not every fact (Mission 15: 63 ms a command in a country of
  // several regions).
  private static differLive(live: World, measures: WorldState['measures'], world: Keyed): Facts {
    const kept = world.relations ??= { positions: this.positions(world.part.base ?? []), by: new Map() };
    const removed: number[] = [], tail: Call[] = [], held = new Set<string>();
    for (const name of live.relationNames()) {
      const list = live.related(name);
      let relation = kept.by.get(name);
      if (relation?.list !== list) {
        relation = this.relation(list, world.index, kept.positions.get(name) ?? []); kept.by.set(name, relation);
      }
      held.add(name); removed.push(...relation.removed); tail.push(...relation.tail);
    }
    for (const [name, positions] of kept.positions) { if (!held.has(name)) { removed.push(...positions); } }
    return { removed: removed.sort((a, b) => a - b), tail, measures, names: live.relationNames() };
  }
  // Where each relation's facts stood among the world's.
  private static positions(base: Call[]): Map<string, number[]> {
    const positions = new Map<string, number[]>();
    base.forEach((c, n) => {
      const those = positions.get(c.name);
      if (those) { those.push(n); } else { positions.set(c.name, [n]); }
    });
    return positions;
  }
  // One relation's facts as they differ from the world's (see `differ`).
  private static relation(list: readonly Call[], index: Map<string, number>, positions: number[]): Relation {
    const kept = new Set<number>(), tail: Call[] = [];
    let last = -1, broken = false;
    for (const r of list) {
      const at = broken ? undefined : index.get(this.fact(r));
      if (at !== undefined && at > last) { kept.add(at); last = at; continue; }
      broken = true; tail.push(r);
    }
    return { list, removed: positions.filter(n => !kept.has(n)), tail };
  }
  // How a state's facts differ from its world's, relation by relation: the world's facts of a relation it still holds,
  // in the world's order, are kept by place; from the first fact of that relation that is new or out of that order,
  // the rest of the relation's facts are the tail. Put back together, each relation's facts come in the order they
  // were held, which is the order the world's rules read them in. (By relation, not over all facts at once: a world
  // lists its facts relation by relation, so a new fact stands among the others of its relation, not at the end.)
  private static differ(facts: WorldState, world: Keyed): Facts {
    const kept = new Set<number>(), tail: Call[] = [], last = new Map<string, number>(), broken = new Set<string>();
    for (const r of facts.relations) {
      const at = broken.has(r.name) ? undefined : world.index.get(this.fact(r));
      if (at !== undefined && at > (last.get(r.name) ?? -1)) { kept.add(at); last.set(r.name, at); continue; }
      broken.add(r.name); tail.push(r);
    }
    const removed: number[] = [];
    for (let n = 0; n < (world.part.base?.length ?? 0); n++) { if (!kept.has(n)) { removed.push(n); } }
    return { removed, tail, measures: facts.measures, names: [...new Set(facts.relations.map(r => r.name))] };
  }
  // A game kept in this browser (packed), or a save file, unpacked, with the world kept beside it. A state is opened
  // only with the world it was kept against (the architecture review's A3: an old world, kept beside a state of a
  // newer one, opened unchecked and played on without the country the company stood in).
  static async opened(text: string, world?: string): Promise<{ parsed: KeptState | Whole | SessionCheckpoint;
    part?: WorldPart; }> {
    const parsed = JSON.parse(await SaveCodec.unpack(text)) as KeptState | Whole | SessionCheckpoint;
    const unpacked = world ? await SaveCodec.unpack(world) : undefined;
    const part = unpacked ? JSON.parse(unpacked) as WorldPart : undefined;
    if (KeptGame.state(parsed) && unpacked && KeptGame.key(unpacked) !== parsed.world) {
      throw new Error('The world this game was kept with is not the one kept beside it in this browser. The game can '
        + 'be opened from a save file, or a new one begun from the title page.');
    }
    return { parsed, ...part ? { part } : {} };
  }
  // Why a game kept by another build cannot be opened by this one, said to the player.
  static unopened(parsed: KeptState | Whole | SessionCheckpoint, error: unknown): Error {
    const made = 'build' in parsed && parsed.build ? ` (edition ${parsed.build})` : '';
    // Of another shape or version, it says what (KeptShape): the edition that kept it beside it, where it is known.
    if (KeptShape.is(error)) {
      return new Error(`${error.message}${made ? ` It was kept by another edition of Kyr${made}.` : ''} A new game can be begun from the title page.`);
    }
    return new Error(`This game was kept by an earlier edition of Kyr${made}, and this one cannot open it (${
      error instanceof Error ? error.message : String(error)}). A new game can be begun from the title page.`);
  }
  // What the page lists a kept game by: its title, where and when the company is, who it is, and its seed.
  static summary(campaign: Campaign, place: string, seed?: string): SaveSummary {
    return { title: campaign.module.name.split(': ')[0]!, where: place.charAt(0).toUpperCase() + place.slice(1),
      when: FictionalTime.at(campaign.readout.elapsed), company: campaign.fighters.map(m => m.name).filter(Boolean)
        .join(', '), ...campaign.running ? {} : { ended: true }, ...seed ? { seed } : {} };
  }
  // A state kept apart from its world (version 2 of the page's own keeping), not a session's checkpoint, which has its
  // own version 2 (OR-1451), nor a save file.
  static state(parsed: KeptState | Whole | SessionCheckpoint): parsed is KeptState {
    return 'version' in parsed && parsed.version === 2 && 'world' in parsed && 'checkpoint' in parsed;
  }
  // A kept state and its world, put back together; or a save that was whole already.
  static join(parsed: KeptState | Whole | SessionCheckpoint, world?: WorldPart): Whole {
    if (KeptGame.state(parsed)) {
      if (!world) { throw new Error('The world this game was played in is no longer kept in this browser.'); }
      const { facts, introduced, state: { seed, ...state }, ...rest } = parsed.checkpoint.save;
      const gone = new Set(facts.removed);
      const kept = (world.base ?? []).filter((_, n) => !gone.has(n));
      const relations = this.ordered([...kept, ...facts.tail], facts.names);
      // The world in its place in the state, after the seed, as the game played on holds it.
      const save = { ...rest, state: { seed, world: { relations, measures: facts.measures }, ...state },
        module: introduced ? { ...world.module, entities: [...world.module.entities, ...introduced] } : world.module,
        ...world.definition ? { definition: world.definition } : {} } as CampaignSave;
      return { checkpoint: { ...parsed.checkpoint, save }, ...parsed.log ? { log: parsed.log } : {},
        ...parsed.bound ? { bound: parsed.bound } : {} };
    }
    return 'checkpoint' in parsed ? parsed : { checkpoint: parsed as SessionCheckpoint };
  }
  // Facts in the order of the relations they are of, each relation's in the order they come (a sort that keeps it).
  private static ordered(facts: Call[], names?: string[]): Call[] {
    if (!names) { return facts; }
    const order = new Map(names.map((n, i) => [n, i]));
    return facts.sort((a, b) => (order.get(a.name) ?? 0) - (order.get(b.name) ?? 0));
  }
  private static fact(c: Call): string { return `${c.name}(${c.args.join(',')})`; }
  // A key for a world's text: FNV-1a, twice over with different primes, so that two worlds are not taken for one.
  static key(text: string): string { return this.named(this.fold(text, 0, text.length, this.unfolded(text))); }
  // The key's two sums before any of the text is folded in, each part of it folded in turn, and the key they make
  // (folded a part at a time, as a world is keyed between the worker's turns: WorldKeying).
  static unfolded(text: string): [number, number] { return [0x811c9dc5, 0x01000193 ^ text.length]; }
  static fold(text: string, from: number, to: number, [a, b]: [number, number]): [number, number] {
    for (let i = from; i < to; i++) {
      const c = text.charCodeAt(i);
      a = Math.imul(a ^ c, 0x01000193) >>> 0;
      b = Math.imul(b ^ c, 0x5bd1e995) >>> 0;
    }
    return [a, b];
  }
  static named([a, b]: [number, number]): string { return `${a.toString(36)}${b.toString(36)}`; }
  // Taken up again, what the company is about and the last thing it did (a game continued after a reload gave no word
  // of either: the play-structure investigation's PT-36).
  static recap(log: readonly Entry[], screen: Screen): Leaf['recap'] {
    const aim = screen.objectives[0], last = log.findLast(e => e.said);
    return { ...aim ? { aim } : {}, ...last ? { last: { said: last.said!, told: last.lines[0] ?? '', at: last.at } } : {} };
  }
}

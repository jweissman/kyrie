import { CountedDown } from './counted-down';
import { CreatureDeclared } from './creature-declared';
import { CreatureFacts } from './creature-facts';
import { Environment } from './environment';
import { QuietWatches } from './quiet-watches';
import { Redeclared, type Joined } from './redeclared';
import { JoinedLives } from './joined-lives';
import type { Turn } from './creature-sources/source';
import type { CampaignActor } from './definition';
import type { Creature } from '../creature';
import type { CreatureStore } from '../creature-store';
import type { World } from 'kyr-lang';

interface Scan { world: World; store: CreatureStore; records: boolean; places: boolean; all: boolean;
  touched: Set<string | undefined>; moved: Set<string | undefined>; references: Map<string, string>; joined?: Joined }
// joined: a group with none of its own left, its bodies in the company, which its life is read by (JoinedLives).
interface Input {
  actor: CampaignActor; members: readonly Creature[]; environment?: string; joined?: readonly Creature[];
}
// Which actors' facts are projected again (see CreatureFacts.project). An actor's projection turns on its members'
// records, the environment where it stands, and what the world holds of the relations the projection writes and
// reads about it; an actor none of these has changed for since the last projection is left as it is. What changed is
// found without going through every actor's facts: a creature's record is replaced when it changes, and a world
// shares a relation's facts with the world before until it writes that relation (Mission 15's profile: every actor's
// facts projected again on every watch of a rest, because a torch burned down).
export class Projection {
  // The relations and measures read for the projection, and for where an actor stands and what is there.
  private static readonly places = ['at', 'unlit', 'terrain'];
  private seen?: World;
  private store?: CreatureStore;
  private revision = -1;
  private inputs = new Map<string, Input>();
  refresh(world: World, actors: readonly CampaignActor[], store: CreatureStore): World {
    if (world === this.seen && store === this.store && store.version === this.revision) { return world; }
    const joined = !!this.seen && this.seen.module !== world.module;
    const dirty = this.dirty(world, actors, store);
    const projected = dirty.length ? CreatureFacts.project(world, dirty, store, this.turned) : world;
    if (joined && Projection.oracle) { Projection.whole(world, projected, actors, store); }
    this.turned.clear();
    this.seen = projected; this.store = store; this.revision = store.version;
    return projected;
  }
  // As it stands, for a copy of the campaign (Campaign.fork) playing in the same world under its own module, with a
  // copy of its creatures: an actor stands projected where it stood here, while each of its members' records is
  // the same in the copy as it was here (a copy's record is made again as it is taken in, and is compared, not
  // assumed). Not as it stands where it does not stand for this world and these creatures: then all of it again.
  // The actors it has read, as it stands (kept beside a country: CountryCache, OR-8418).
  get read(): string[] { return [...this.inputs.keys()]; }
  forked(world: World, was: CreatureStore, to: { world: World; store: CreatureStore }): Projection {
    const copy = new Projection(), store = to.store;
    if (this.seen !== world || this.store !== was || this.revision !== was.version) { return copy; }
    copy.seen = to.world; copy.store = store; copy.revision = store.version;
    for (const [id, input] of this.inputs) {
      const members = input.members.map(c => store.peek(c.id)), joined = input.joined?.map(c => store.peek(c.id));
      if (Projection.alike(input.members, members) && Projection.alike(input.joined ?? [], joined ?? [])) {
        copy.inputs.set(id, { ...input, members, ...joined ? { joined } : {} });
      }
    }
    return copy;
  }
  // As it stood when a game this engine kept was saved (a trusted restore: Campaign): every actor projected at this
  // world with these creatures, as a save is made only once its facts are kept (Campaign.save). A game taken up from a
  // world made ahead had projected every actor of its country again at its first act (0.27 s), finding nothing.
  // A save's facts as it is taken up: settled where it was kept whole by this engine, else checked against what its
  // creatures project (CreatureFacts.saved): the same, and so settled too, or stale and to be projected again.
  static restored(world: World, actors: readonly CampaignActor[], store: CreatureStore,
    handed: { trusted?: boolean; settled?: boolean; projected?: readonly string[] }): Projection | 'stale' {
    if (handed.settled && handed.trusted) { return Projection.settled(world, actors, store, handed.projected); }
    return CreatureFacts.saved(world, [...actors], store) === 'stale' ? 'stale' : Projection.settled(world, actors, store);
  }
  // Whether each of these has the facts its creatures project, in this world as it stands: every one has been read,
  // and what has changed since, read now as the next refresh would read it, changes no fact.
  holds(world: World, actors: readonly CampaignActor[], store: CreatureStore): boolean {
    return actors.every(a => this.inputs.get(a.id)?.actor === a) && this.refresh(world, actors, store) === world;
  }
  // projected: those it had read, where not all (a country kept, its kits' people joined unprojected: OR-8418); the
  // rest stand unread, to be read whole when it is next refreshed.
  static settled(world: World, actors: readonly CampaignActor[], store: CreatureStore, projected?: readonly string[])
    : Projection {
    const p = new Projection(), read = projected && new Set(projected);
    p.seen = world; p.store = store; p.revision = store.version; p.scanned = [...actors];
    for (const actor of actors) {
      if (read && !read.has(actor.id)) { continue; }
      p.inputs.set(actor.id, { actor, members: actor.members.map(id => store.peek(id)),
        environment: Environment.of(world, actor.id), ...Projection.joined(world, actor, store) });
    }
    return p;
  }
  private dirty(world: World, actors: readonly CampaignActor[], store: CreatureStore): CampaignActor[] {
    const seen = this.seen;
    // A module joined (an installation) reads again only those whose projection reads what it declares otherwise
    // (Redeclared); the facts it writes are found as any others are, by what differs.
    const joined = seen && seen.module !== world.module && seen.sameLine(world) && !QuietWatches.afresh
      && !Projection.afresh ? Redeclared.between(seen.module, world.module, store.catalog) : undefined;
    const all = !seen || !seen.sameLine(world) || (seen.module !== world.module && (!joined || joined.all));
    const touched = new Set((all ? [] : world.differing(seen, CreatureFacts.reads)).flatMap(c => c.args));
    const moves = all ? [] : world.differing(seen, Projection.places), moved = new Set(moves.map(c => c.args[0]));
    // A place gone dark or lit, or its ground said, may be anyone's environment.
    const places = all || moves.some(c => c.name !== 'at');
    const records = store !== this.store || store.version !== this.revision;
    const references = CreatureDeclared.of(world.module).references, dirty: CampaignActor[] = [];
    const scan = { world, store, records, places, all, touched, moved, references, joined };
    // Where only facts were written (the actors, their records and every place's darkness and ground as they were),
    // only the actors those facts name, or who moved, are read again: of the country's hundreds of actors, a watch on
    // a route had read every one again, several times a watch, to find none or one (OR-721).
    if (!all && !joined && !records && !places && !QuietWatches.afresh && this.same(actors)) {
      const named = this.named(actors, references), at = new Set<number>();
      const every = QuietWatches.witness && actors.filter(a => this.stale(a, scan, false));
      for (const id of [...touched, ...moved]) { for (const i of named.get(id!) ?? []) { at.add(i); } }
      for (const i of [...at].sort((a, b) => a - b)) { if (this.stale(actors[i]!, scan)) { dirty.push(actors[i]!); } }
      if (every) { Projection.checked(every, dirty); }
      return dirty;
    }
    for (const actor of actors) { if (this.stale(actor, scan)) { dirty.push(actor); } }
    this.scanned = [...actors]; this.index = undefined;
    return dirty;
  }
  // Under the oracle (test/projection-joined), a module joined is held to every actor projected again: the same
  // facts and measures, in the same order. Afresh, everyone is projected again (as before Redeclared), for a game
  // played so to be compared with one played as the game plays it.
  static oracle = false;
  // Whether every actor projected afresh would change anything of the world (OR-8417, the kept projection's oracle):
  // what it would hold that the world does not, what the world holds that it would not, and none at all (same).
  static against(world: World, actors: readonly CampaignActor[], store: CreatureStore)
    : { missing: string[]; extra: string[]; same: boolean } {
    const whole = CreatureFacts.project(world, [...actors], store), has = new Set(world.describe());
    const had = new Set(whole.describe());
    return { missing: [...had].filter(f => !has.has(f)), extra: [...has].filter(f => !had.has(f)),
      same: whole === world };
  }
  static afresh = false;
  private static whole(world: World, projected: World, actors: readonly CampaignActor[], store: CreatureStore) {
    const whole = CreatureFacts.project(world, [...actors], store);
    if (JSON.stringify(whole.view) !== JSON.stringify(projected.view)) {
      const was = new Set(projected.describe()), missed = whole.describe().filter(f => !was.has(f));
      throw new Error(`Projection: a module joined left ${missed.slice(0, 5).join('; ') || 'the order'} otherwise`);
    }
  }
  // Under the oracle (test/quiet-watches), the actors read again are those a reading of every one finds.
  private static checked(every: CampaignActor[], dirty: CampaignActor[]) {
    if (every.length !== dirty.length || every.some((a, i) => a !== dirty[i])) {
      throw new Error(`Projection: ${dirty.map(a => a.id).join()} read again, not ${every.map(a => a.id).join()}`);
    }
  }
  private stale(actor: CampaignActor, at: Scan, keep = true) {
    const was = this.inputs.get(actor.id), kept = was?.actor === actor ? was : undefined;
    const members = at.records || !kept ? actor.members.map(id => at.store.peek(id)) : kept.members;
    const environment = at.places || !kept || at.moved.has(actor.id) ? Environment.of(at.world, actor.id)
      : kept.environment;
    // Its bodies in the company, where it has none of its own: read again where the records or who joined it changed.
    const { joined } = at.records || !kept || at.touched.has(actor.id) ? Projection.joined(at.world, actor, at.store)
      : kept;
    if (keep) { this.inputs.set(actor.id, { actor, members, environment, ...joined ? { joined } : {} }); }
    if (at.all || !kept || Projection.replaced(kept.members, members, at)
      || Projection.replaced(kept.joined ?? [], joined ?? [], at)
      || at.touched.has(actor.id) || actor.members.some(id => at.touched.has(at.references.get(id) ?? id))
      || (at.joined && Redeclared.others(at.joined, actor, members,
        { world: at.world, catalog: at.store.catalog, environment }))) {
      return true;
    }
    // One a remedy joined would help, and nothing else of whom changed: read again for that alone (the Relief source;
    // OR-8418). Under the oracle, all of it.
    if (at.joined && Redeclared.relieved(at.joined, members)) {
      if (keep && !QuietWatches.afresh && !Projection.oracle) { this.turned.set(actor, new Set(['remedy'])); }
      return true;
    }
    // The player's company come somewhere new may have earned a surface there (a library: see Earned); and what it can
    // do turns on the ground it stands on (its environment). Of the player's company, where nothing else of it has
    // changed, only the sources that turn on it are asked (Source.again: a journey had projected the whole company
    // again on every leg to find nothing changed, 28 times on the golden walk's 17 legs, 64 ms); under the oracle, all
    // of it.
    const moved = !!actor.player && at.moved.has(actor.id), ground = kept.environment !== environment;
    if (keep && actor.player && (moved || ground) && !QuietWatches.afresh) {
      this.turned.set(actor, new Set([...moved ? ['place'] as const : [], ...ground ? ['ground'] as const : []]));
    }
    return moved || ground;
  }
  // Those of whom a few sources alone are asked again, and for which turns (see stale).
  private readonly turned = new Map<CampaignActor, ReadonlySet<Turn>>();
  // The actors last read whole, and by whom each is named (itself, its members, or who stands for them).
  private scanned: readonly CampaignActor[] = [];
  private index?: { references: Map<string, string>; named: Map<string, number[]> };
  private same(actors: readonly CampaignActor[]): boolean {
    return actors.length === this.scanned.length && actors.every((a, i) => a === this.scanned[i]);
  }
  private named(actors: readonly CampaignActor[], references: Map<string, string>): Map<string, number[]> {
    if (this.index?.references === references) { return this.index.named; }
    const named = new Map<string, number[]>();
    for (const [i, actor] of actors.entries()) {
      for (const id of [actor.id, ...actor.members.map(m => references.get(m) ?? m)]) {
        const those = named.get(id);
        if (!those) { named.set(id, [i]); } else if (those.at(-1) !== i) { those.push(i); }
      }
    }
    this.index = { references, named };
    return named;
  }
  // A group with none of its own left, its bodies in the company (JoinedLives): a recruit dying there kills it
  // (OR-8744: a group read again only for its own members, of whom it had none, was never written dead).
  private static joined(world: World, actor: CampaignActor, store: CreatureStore): { joined?: readonly Creature[] } {
    if (actor.members.length) { return {}; }
    const joined = JoinedLives.of(world, actor, store);
    return joined.length ? { joined } : {};
  }
  // Whether a copy's records are each the same as here (see forked).
  private static alike(was: readonly Creature[], is: readonly Creature[]): boolean {
    return is.every((c, i) => JSON.stringify(c) === JSON.stringify(was[i]));
  }
  // Whether any is another record than it was, in more than the time its conditions have left: a wait from night to
  // noon with somebody under one had projected their band again at each of its 78 watches, to write nothing (OR-14250).
  private static replaced(was: readonly Creature[], is: readonly Creature[], { world, store }: Scan): boolean {
    return was.length !== is.length || is.some((c, i) => c !== was[i] && (QuietWatches.afresh
      || !CountedDown.alone(was[i]!, c, CreatureDeclared.of(world.module), store.catalog)));
  }
}

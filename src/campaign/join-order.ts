import { ModuleLine, WorldSlots, type Module, type Placing, World } from 'kyr-lang';
import type { Campaign } from './campaign';
import type { CampaignDefinition } from './definition';
import { CreatureStore } from '../creature-store';
import { JoinedCheck } from './joined-check';
import { RuleWakes } from './rule-wakes';
import { ModuleInstallations } from './module-installations';
import { KeptJoins, type KeptJoinOrder, type SlotHeld } from './kept-joins';
import { JoinLookups } from './join-lookups';
import { PlacedRead } from './placed-read';
import { SlotsRead } from './slots-read';

// What a campaign is as a module joins it: its module, its definition, its world and its creatures.
export interface Joined { module: Module; definition: CampaignDefinition; world: World; store: CreatureStore }
// Where a module held back would have joined the world (its slot, as the world was assembled: what was installed
// before it, at its place in the installation's order, its rank): SlotHeld.
// A list as a module joined it, as it stood at the module's slot, and as the module declares it; which list it is
// (its entries read by their keys: see key), and the modules it is of, for an entity found by its id.
interface Lists<T> { was: readonly T[]; slot: readonly T[]; own?: readonly T[]; list?: string;
  modules?: { now: Module; slot: Module } }
interface Rank { rank: number }

// A placement held back joins where the world installed whole holds it, not after everything (OR-7850): its modules
// set among the installations at their place in the world's order, and what each brings (its entities, rules, acts,
// observations, people, creatures, facts and measures) after what was installed before it and holds still, so that
// the record of every command after (what changed, in the order the world holds it; who was perceived, in its
// module's order) is what the world installed whole would have kept, byte for byte. Held with the campaign while it
// is played (and with its copies), and kept with a game (KeptJoins): a game opened again takes up what it holds back
// where the game never kept would have.
export class JoinOrder {
  private readonly slots = new Map<string, SlotHeld>();
  // What was placed by a module taken up, by the rank of its slot: entries of the world and of its lists.
  private readonly ranks = new Map<unknown, number>();
  // What was read of the lists placed, for the next placement (see JoinLookups).
  private look = new JoinLookups();
  // What was read of the slots' lists as they were last kept, for them all; begun again where a slot is taken up, whose
  // join writes the lists anyway.
  private read = new SlotsRead();
  // The lists of the module and of its definition that a module's join adds to, each by what names an entry once: its
  // mark and its fields (none: the entry itself).
  private static readonly module: Record<string, readonly string[]> = { entities: ['e', 'id'],
    relations: ['r', 'name'], measures: ['m', 'name'], queries: ['q', 'name'], rules: ['w', 'id'],
    actions: ['a', 'id'], observations: ['o', 'id'], objectives: ['j', 'id'], pursuits: ['p', 'actor', 'id'],
    kinds: ['k'], initial: [], semantic: [] };
  private static readonly definition: Record<string, readonly string[]> = { installations: ['i', 'id'],
    actors: ['c', 'id'], creatures: ['b', 'id'], pressures: ['s', 'id'], outcomes: ['u', 'id'] };
  private static readonly keys: Record<string, readonly string[]> = { ...this.module, ...this.definition };
  // What a campaign is as a module joins it: its definition with its actors as they stand (tickState), read by their
  // keys.
  static joined(c: Campaign): Joined {
    return { module: c.module, definition: c.tickState.definition, world: c.world, store: c.tickState.creatures };
  }
  // Kept as the world is assembled, for a module held back: where it would have been installed.
  slot(id: string, rank: number, at: Joined) {
    this.slots.set(id, { module: this.stood(at.module), definition: at.definition, world: World.named(at.world),
      creatures: JoinOrder.ids(at.store), rank });
  }
  // A module's lists as they stood, lists of their own, and nothing else of it: held as itself, everything worked out
  // of the module and of each of its lists (kept by them, weakly) was held for as long as the slot was. Two held back
  // one after the other stand at one module: a world being assembled only adds to its lists, so it is the same where
  // none has grown.
  private stood(m: Module): Module {
    const lists = Object.keys(JoinOrder.module), was = [...this.slots.values()].at(-1)?.module;
    if (was && was.catalog === m.catalog
      && lists.every(l => JoinOrder.read(was, l).length === JoinOrder.read(m, l).length)) { return was; }
    return { ...Object.fromEntries(lists.map(l => [l, [...JoinOrder.read(m, l)]])),
      ...m.catalog ? { catalog: m.catalog } : {} } as unknown as Module;
  }
  // Kept with a game, while it holds a slot (see KeptJoins): by what each list and each name of the world holds still.
  kept(now: Joined): KeptJoinOrder | undefined {
    if (!this.slots.size) { return undefined; }
    return { slots: [...this.slotted(now)], ...this.taken(now) };
  }
  private taken(now: Joined) {
    this.read.placed ??= new PlacedRead(this.ranks, Math.max(...[...this.slots.values()].map(s => s.rank)));
    return this.read.placed.kept(now.world, now.module);
  }
  private *slotted(now: Joined): Generator<KeptJoinOrder['slots'][number]> {
    const is = { ...now, creatures: JoinOrder.ids(now.store) }, keys = { module: JoinOrder.module,
      definition: JoinOrder.definition, read: this.read };
    for (const [id, slot] of this.slots) { yield KeptJoins.slot(id, slot, is, keys); }
    this.read.done();
  }
  // What the next keep reads of the slots and of what was placed, a slot at a time, before it is asked for (the engine,
  // while the player reads): the first of a life, some fifty milliseconds in one piece, had begun as the first press
  // was made (OR-12924).
  static *ahead(c: Campaign): Generator<void> {
    const slots = c.joins.slotted(this.joined(c));
    while (!slots.next().done) { yield; }
    if (c.joins.slots.size) { c.joins.taken(this.joined(c)); }
  }
  // A campaign's, for its save (none where it holds no slot).
  static keptOf(c: Campaign): { joins?: KeptJoinOrder } {
    const joins = c.joins.kept(this.joined(c));
    return joins ? { joins } : {};
  }
  // Found again in a game opened from one kept (none kept: none held).
  static restored(kept: KeptJoinOrder | undefined, now: Joined): JoinOrder {
    const order = new JoinOrder();
    if (!kept) { return order; }
    const is = { ...now, creatures: JoinOrder.ids(now.store) }, keys = { module: this.module,
      definition: this.definition };
    const restored = new KeptJoins();
    for (const slot of kept.slots) { order.slots.set(slot.id, restored.held(slot, is, keys)); }
    for (const [k, rank] of kept.ranks) { order.ranks.set(k, rank); }
    for (const [entry, rank] of kept.entries) {
      const found = WorldSlots.entry(now.world, entry);
      if (found) { order.ranks.set(found, rank); }
    }
    for (const [list, i, rank] of kept.listed) {
      const found = KeptJoins.read(now.module, list)[i];
      if (found !== undefined) { order.ranks.set(found, rank); }
    }
    return order;
  }
  // A copy's, the same slots and what was placed so far.
  fork(): JoinOrder {
    const copy = new JoinOrder();
    for (const [id, slot] of this.slots) { copy.slots.set(id, slot); }
    for (const [k, rank] of this.ranks) { copy.ranks.set(k, rank); }
    return copy;
  }
  // This, held by a mark of the campaign; one no mark holds is its campaign's own (taking).
  mark(): this { this.marked = true; return this; }
  private marked = false;
  // This, for a module to be placed (place takes its slot and ranks what it brought): one of its own where it holds
  // the module's slot, so that a mark of the campaign keeps the order as it stood and a take-up undone part-way joins
  // where it would have when it is taken up again (OR-12299). What was read of the lists is shared: it is checked
  // against the list at each reading.
  taking(id: string): JoinOrder {
    if (!this.slots.has(id) || !this.marked) { return this; }
    const own = this.fork();
    own.look = this.look;
    return own;
  }
  // A module taken up (id), joined: what it brought (in `now` and not in `was`), and what it declares that no module
  // before it had but one after it brought first (a kind of thing a part's cache holds, declared by the den held back:
  // the world whole had it where the den joined), set at its slot. As it is where none was kept (a game opened again,
  // a module never held back).
  place(id: string, was: Joined, joined: Pick<Joined, 'world' | 'store'>,
    next: { module: Module; campaign?: CampaignDefinition; own: Module }): Joined {
    const now = { ...joined, module: next.module, definition: next.campaign! }, slot = this.slots.get(id);
    if (!slot) { return now; }
    this.slots.delete(id); this.read = new SlotsRead();
    const at = { rank: slot.rank, own: next.own };
    const module = this.lists(JoinOrder.module, at, [was.module, slot.module, now.module]);
    const catalog = this.catalog(at, [was.module, slot.module, module]);
    const placedModule = catalog ? { ...module, catalog } : module;
    const lists = this.lists(JoinOrder.definition, at, [was.definition, slot.definition, now.definition]);
    const definition = { ...lists, schemas: placedModule.actions } as CampaignDefinition;
    // Its module's line kept (what was checked and worked out of the one it joined is carried to it: JoinedCheck,
    // ModuleLine), and its world under it.
    const moved = placedModule !== now.module;
    if (moved) {
      JoinedCheck.joined(placedModule, was.module);
      RuleWakes.joined(was.module, placedModule, ModuleLine.mark(now.module).brought);
      ModuleInstallations.reordered(now.module, placedModule);
    }
    const placed = now.world.placed(was.world, KeptJoins.world(slot), this.placing(slot.rank));
    const world = moved ? placed.withModule(placedModule) : placed;
    const ids = JoinOrder.ids.bind(JoinOrder);
    const creatures = this.order(ids(now.store), { was: ids(was.store), slot: slot.creatures }, at);
    const store = creatures || catalog ? now.store.with(catalog ? CreatureStore.catalogOf(catalog) : now.store.catalog,
      [], creatures ?? ids(now.store)) : now.store;
    return { module: placedModule, definition, world, store };
  }
  private static ids(store: CreatureStore): string[] { return store.live.map(c => c.id); }
  private lists<T extends object>(keyed: Record<string, readonly string[]>, at: Rank & { own: Module },
    [was, slot, now]: [T, T, T]): T {
    const out: Record<string, unknown> = {}, read = JoinOrder.read.bind(JoinOrder);
    for (const list of Object.keys(keyed)) {
      // An entity found by its id where the world keeps them so (ModuleInstallations.entity), not by reading every one.
      const modules = list === 'entities' ? { now: now as Module, slot: slot as Module } : undefined;
      const order = this.order(read(now, list), { was: read(was, list), slot: read(slot, list),
        own: read(at.own, list), list, ...modules ? { modules } : {} }, at);
      if (order) { out[list] = order; }
    }
    return Object.keys(out).length ? { ...now, ...out } as T : now;
  }
  private static read(m: object, list: string): unknown[] {
    return (m as Record<string, unknown[] | undefined>)[list] ?? [];
  }
  // What names an entry of a list once (see module, definition): an entry of a list of no keys (a creature's id, a
  // kind's family and id) itself.
  private key(list: string | undefined, x: unknown): unknown {
    const keyed = list ? JoinOrder.keys[list] : undefined;
    if (!keyed?.length) { return x; }
    return this.look.key(list!, x, () => {
      const [mark, ...fields] = keyed;
      return fields.length ? `${mark}:${fields.map(f => (x as Record<string, string>)[f]).join(':')}`
        : `${mark}:${String(x)}`;
    });
  }
  // Its kinds of thing, each family's in the order the world whole would have declared them.
  private catalog(at: Rank & { own: Module }, [was, slot, now]: Module[]): Module['catalog'] {
    const out: Record<string, unknown> = {};
    for (const family of ['items', 'species', 'peoples', 'callings'] as const) {
      const of = [now, was, slot, at.own].map(m => Object.keys(m?.catalog?.[family] ?? {}).map(k => `${family}:${k}`));
      const order = this.order(of[0]!, { was: of[1]!, slot: of[2]!, own: of[3]! }, at);
      const kinds = now!.catalog?.[family] as Record<string, unknown> | undefined;
      if (order && kinds) {
        out[family] = Object.fromEntries(order.map(k => k.slice(family.length + 1)).map(k => [k, kinds[k]]));
      }
    }
    return Object.keys(out).length ? { ...now!.catalog, ...out } as Module['catalog'] : undefined;
  }
  private earlier(rank: number, key: unknown): boolean { return (this.ranks.get(key) ?? Infinity) < rank; }
  private earlierName(rank: number, name: string): boolean { return this.earlier(rank, `n:${name}`); }
  private placed(rank: number, key: unknown) { this.ranks.set(key, rank); }
  private placedName(rank: number, name: string) { this.ranks.set(`n:${name}`, rank); }
  private placing(rank: number): Placing {
    return { earlier: this.earlier.bind(this, rank), earlierName: this.earlierName.bind(this, rank),
      placed: this.placed.bind(this, rank), placedName: this.placedName.bind(this, rank) };
  }
  // Whether an entry of a list was placed by a module of a slot before this one's.
  private before<T>(of: Lists<T>, rank: number, x: T): boolean { return this.earlier(rank, this.key(of.list, x)); }
  // A list with what is new since `was` (and what the module declares that came first after its slot) set after the
  // last of those it held at its slot (or placed before it), the rest after: a part's declarations, set among its
  // host's own (CompanyFirst), stand before it as in the world whole. Undefined where nothing moves.
  // A join appends (KeyedList.union): what it added stands after what it joined, and what was held at the slot stands
  // in it in its order, its last found by itself; where not, each is read by its key (keyed).
  private order<T>(list: readonly T[], of: Lists<T>, at: Rank): T[] | undefined {
    const { was, slot } = of, key = this.key.bind(this, of.list);
    const last = slot.length ? list.lastIndexOf(slot.at(-1)!, was.length - 1) : -1;
    if (list.length < was.length || (was.length && list[was.length - 1] !== was.at(-1)) || (slot.length && last < 0)) {
      return this.keyed(list, of, at);
    }
    let from = last + 1;
    while (from < was.length && this.before(of, at.rank, list[from]!)) { from++; }
    const added = list.slice(was.length), fresh = new Set(added.map(key));
    const own = new Map((of.own ?? []).map((x, i) => [key(x), i]));
    const firsts = this.firsts(list, of, { fresh, own, rank: at.rank });
    if (!added.length && !firsts.length) { return undefined; }
    const placed = JoinOrder.declared([...firsts, ...added], own, key);
    for (const x of placed) { this.ranks.set(key(x), at.rank); }
    if (!firsts.length && from === was.length) { return undefined; }
    const moved = new Set(firsts), without = JoinOrder.without.bind(JoinOrder);
    const out = [...without(list.slice(0, from), moved), ...placed, ...without(list.slice(from, was.length), moved)];
    if (of.list) { this.look.placed(of.list, list, out, key); }
    return out;
  }
  // In the order the module declares them, as the world whole took them in.
  private static declared<T>(xs: readonly T[], own: ReadonlyMap<unknown, number>, key: (x: T) => unknown): T[] {
    return xs.map((x, i) => ({ x, i: own.get(key(x)) ?? i })).sort((a, b) => a.i - b.i).map(a => a.x);
  }
  private static without<T>(xs: T[], moved: ReadonlySet<T>): T[] {
    return moved.size ? xs.filter(x => !moved.has(x)) : xs;
  }
  // What the module declares that it would have brought first, one after its slot having brought it (see place).
  private firsts<T>(list: readonly T[], of: Lists<T>, by: Rank & { fresh: Set<unknown>; own: Map<unknown, number> }) {
    const key = this.key.bind(this, of.list), { fresh, own, rank } = by;
    const wanted = [...own.keys()].filter(k => !fresh.has(k));
    if (!wanted.length) { return []; }
    const name = of.list ?? '', slots = this.slotLists.bind(this, of), look = this.look;
    if (of.modules) {
      const nf = (of.own ?? []).filter(x => !fresh.has(key(x)));
      const there = look.holds(of.modules.slot.entities, { key: key as (x: unknown) => unknown, slots, keyed: true });
      const nh = nf.filter(x => !there(x));
      const { now } = of.modules, found = nh
        .flatMap(x => ModuleInstallations.entity(now, (x as { id: string }).id) ?? []);
      return [...new Set(found as T[])].filter(x => !this.before(of, rank, x));
    }
    const xs = of.list ? look.among(name, list, of.was.length, { keys: wanted, key: key as (x: unknown) => unknown })
      : undefined;
    if (!xs) {
      const there = new Set(of.slot);
      return list.slice(0, of.was.length).filter(x => own.has(key(x)) && !there.has(x) && !this.before(of, rank, x));
    }
    const there = look.holds(of.slot, { key: key as (x: unknown) => unknown, slots });
    return (xs as T[]).filter(x => !there(x) && !this.before(of, rank, x));
  }
  // The slots' lists of this one (what JoinLookups reads a slot's list by).
  private slotLists<T>(of: Lists<T>): (readonly unknown[])[] {
    const name = of.list!, definition = name in JoinOrder.definition;
    return [...this.slots.values()].map(s => (definition ? s.definition : s.module) as unknown as
      Record<string, readonly unknown[] | undefined>).map(l => l[name] ?? []);
  }
  // The same, each read by its key: a list a join set among what it had (a part's, ModuleExtension).
  private keyed<T>(list: readonly T[], of: Lists<T>, at: Rank): T[] | undefined {
    const key = this.key.bind(this, of.list), had = new Set(of.was.map(key));
    const there = new Set(of.slot.map(key)), own = new Map((of.own ?? []).map((x, i) => [key(x), i]));
    const moves = list.map(x => !had.has(key(x))
      || (own.has(key(x)) && !there.has(key(x)) && !this.before(of, at.rank, x)));
    const added = JoinOrder.declared(list.filter((_, i) => moves[i]), own, key);
    if (!added.length) { return undefined; }
    const kept = list.filter((_, i) => !moves[i]);
    const from = kept.findLastIndex(x => there.has(key(x)) || this.before(of, at.rank, x)) + 1;
    for (const x of added) { this.ranks.set(key(x), at.rank); }
    const order = [...kept.slice(0, from), ...added, ...kept.slice(from)];
    return order.every((x, i) => x === list[i]) ? undefined : order;
  }
}

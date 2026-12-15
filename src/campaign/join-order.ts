import type { Module, Placing, World } from 'kyr-lang';
import type { CampaignDefinition } from './definition';
import { CreatureStore } from '../creature-store';
import { JoinedCheck } from './joined-check';
import { RuleWakes } from './rule-wakes';
import { ModuleInstallations } from './module-installations';

// What a campaign is as a module joins it: its module, its definition, its world and its creatures.
export interface Joined { module: Module; definition: CampaignDefinition; world: World; store: CreatureStore }
// Where a module held back would have joined the world (its slot, as the world was assembled: what was installed
// before it, at its place in the installation's order, its rank).
interface Slot extends Joined { rank: number }
type Keyed = (x: never) => unknown;
// A list as a module joined it, as it stood at the module's slot, and as the module declares it; each entry's key.
// found: where an entry the module declares stands in the list, and whether it stood there at the slot.
interface Lists<T> { was: readonly T[]; slot: readonly T[]; own?: readonly T[]; key?: (x: T) => unknown;
  found?: (x: T) => { at?: T; there: boolean } }

// A placement held back joins where the world installed whole holds it, not after everything (OR-7850): its modules
// set among the installations at their place in the world's order, and what each brings (its entities, rules, acts,
// observations, people, creatures, facts and measures) after what was installed before it and holds still, so that
// the record of every command after (what changed, in the order the world holds it; who was perceived, in its
// module's order) is what the world installed whole would have kept, byte for byte. Held with the campaign while it
// is played (and with its copies), never kept with a game: a game opened again takes up what it holds back after
// everything, as before.
export class JoinOrder {
  private readonly slots = new Map<string, Slot>();
  // What was placed by a module taken up, by the rank of its slot: entries of the world and of its lists.
  private readonly ranks = new Map<unknown, number>();
  // The lists of the module and of its definition that a module's join adds to, each by what names an entry once.
  private static readonly module: Record<string, Keyed> = { entities: (e: { id: string }) => `e:${e.id}`,
    relations: (s: { name: string }) => `r:${s.name}`, measures: (s: { name: string }) => `m:${s.name}`,
    queries: (q: { name: string }) => `q:${q.name}`, rules: (r: { id: string }) => `w:${r.id}`,
    actions: (a: { id: string }) => `a:${a.id}`, observations: (o: { id: string }) => `o:${o.id}`,
    objectives: (o: { id: string }) => `j:${o.id}`, pursuits: (p: { id: string; actor: string }) => `p:${p.actor}:${p.id}`,
    kinds: (k: string) => `k:${k}`, initial: (c: object) => c, semantic: (s: object) => s };
  private static readonly definition: Record<string, Keyed> = { installations: (m: { id: string }) => `i:${m.id}`,
    actors: (a: { id: string }) => `c:${a.id}`, creatures: (c: { id: string }) => `b:${c.id}`,
    pressures: (p: { id: string }) => `s:${p.id}`, outcomes: (o: { id: string }) => `u:${o.id}` };
  // Kept as the world is assembled, for a module held back: where it would have been installed.
  slot(id: string, rank: number, at: Joined) { this.slots.set(id, { ...at, rank }); }
  // A copy's, the same slots and what was placed so far.
  fork(): JoinOrder {
    const copy = new JoinOrder();
    for (const [id, slot] of this.slots) { copy.slots.set(id, slot); }
    for (const [k, rank] of this.ranks) { copy.ranks.set(k, rank); }
    return copy;
  }
  // A module taken up (id), joined: what it brought (in `now` and not in `was`), and what it declares that no module
  // before it had but one after it brought first (a kind of thing a part's cache holds, declared by the den held back:
  // the world whole had it where the den joined), set at its slot. As it is where none was kept (a game opened again,
  // a module never held back).
  place(id: string, was: Joined, joined: Pick<Joined, 'world' | 'store'>,
    next: { module: Module; campaign?: CampaignDefinition; own: Module }): Joined {
    const now = { ...joined, module: next.module, definition: next.campaign! }, slot = this.slots.get(id);
    if (!slot) { return now; }
    const at = { rank: slot.rank, own: next.own };
    const module = this.lists(JoinOrder.module, at, [was.module, slot.module, now.module]);
    const catalog = this.catalog(at, [was.module, slot.module, module]);
    const placedModule = catalog ? { ...module, catalog } : module;
    const lists = this.lists(JoinOrder.definition, at, [was.definition, slot.definition, now.definition]);
    const definition = { ...lists, schemas: placedModule.actions } as CampaignDefinition;
    // Its module's line kept (what was checked and worked out of the one it joined is carried to it: JoinedCheck,
    // ModuleLine), and its world under it.
    const moved = placedModule !== now.module;
    if (moved) { JoinedCheck.joined(placedModule, was.module); RuleWakes.joined(was.module, placedModule); }
    const placed = now.world.placed(was.world, slot.world, this.placing(slot.rank));
    const world = moved ? placed.withModule(placedModule) : placed;
    const ids = (s: CreatureStore) => s.live.map(c => `b:${c.id}`);
    const creatures = this.order(ids(now.store), { was: ids(was.store), slot: ids(slot.store) }, at);
    const store = creatures || catalog ? now.store.with(catalog ? CreatureStore.catalogOf(catalog) : now.store.catalog,
      [], (creatures ?? ids(now.store)).map(k => k.slice(2))) : now.store;
    return { module: placedModule, definition, world, store };
  }
  private lists<T extends object>(keyed: Record<string, Keyed>, at: { rank: number; own: Module },
    [was, slot, now]: [T, T, T]): T {
    const out: Record<string, unknown> = {};
    for (const [list, key] of Object.entries(keyed)) {
      const read = (m: object) => ((m as Record<string, unknown[] | undefined>)[list] ?? []) as never[];
      // An entity found by its id where the world keeps them so (ModuleInstallations.entity), not by reading every one.
      const found = list === 'entities' ? (x: { id: string }) => ({ at: ModuleInstallations.entity(now as Module, x.id),
        there: !!ModuleInstallations.entity(slot as Module, x.id) }) as never : undefined;
      const order = this.order(read(now), { was: read(was), slot: read(slot), own: read(at.own), key, found }, at);
      if (order) { out[list] = order; }
    }
    return Object.keys(out).length ? { ...now, ...out } as T : now;
  }
  // Its kinds of thing, each family's in the order the world whole would have declared them.
  private catalog(at: { rank: number; own: Module }, [was, slot, now]: Module[]): Module['catalog'] {
    const families = ['items', 'species', 'peoples', 'callings'] as const, out: Record<string, unknown> = {};
    for (const family of families) {
      const keys = (m?: Module) => Object.keys(m?.catalog?.[family] ?? {}).map(k => `k:${family}:${k}`);
      const order = this.order(keys(now), { was: keys(was), slot: keys(slot), own: keys(at.own) }, at);
      const kinds = now!.catalog?.[family] as Record<string, unknown> | undefined;
      const id = (k: string) => k.slice(family.length + 3);
      if (order && kinds) { out[family] = Object.fromEntries(order.map(k => [id(k), kinds[id(k)]])); }
    }
    return Object.keys(out).length ? { ...now!.catalog, ...out } as Module['catalog'] : undefined;
  }
  private earlier(key: unknown, rank: number): boolean { return (this.ranks.get(key) ?? Infinity) < rank; }
  private placing(rank: number): Placing {
    return { earlier: e => this.earlier(e, rank), earlierName: n => this.earlier(`n:${n}`, rank),
      placed: e => this.ranks.set(e, rank), placedName: n => this.ranks.set(`n:${n}`, rank) };
  }
  // A list with what is new since `was` (and what the module declares that came first after its slot) set after the
  // last of those it held at its slot (or placed before it), the rest after: a part's declarations, set among its
  // host's own (CompanyFirst), stand before it as in the world whole. Undefined where nothing moves.
  // A join appends (KeyedList.union): what it added stands after what it joined, and what was held at the slot stands
  // in it in its order, its last found by itself; where not, each is read by its key (keyed).
  private order<T>(list: readonly T[], of: Lists<T>, at: { rank: number }): T[] | undefined {
    const { was, slot } = of, key = of.key ?? (x => x), earlier = (x: T) => this.earlier(key(x), at.rank);
    const last = slot.length ? list.lastIndexOf(slot.at(-1)!, was.length - 1) : -1;
    if (list.length < was.length || (was.length && list[was.length - 1] !== was.at(-1)) || (slot.length && last < 0)) {
      return this.keyed(list, of, at);
    }
    let from = last + 1;
    while (from < was.length && earlier(list[from]!)) { from++; }
    const added = list.slice(was.length), fresh = new Set(added.map(key));
    const own = new Map((of.own ?? []).map((x, i) => [key(x), i]));
    const firsts = this.firsts(list, of, { fresh, own, earlier });
    if (!added.length && !firsts.length) { return undefined; }
    const placed = [...firsts, ...added].map((x, i) => ({ x, i: own.get(key(x)) ?? i })).sort((a, b) => a.i - b.i)
      .map(a => a.x);
    for (const x of placed) { this.ranks.set(key(x), at.rank); }
    if (!firsts.length && from === was.length) { return undefined; }
    const moved = new Set(firsts), all = (xs: T[]) => firsts.length ? xs.filter(x => !moved.has(x)) : xs;
    return [...all(list.slice(0, from)), ...placed, ...all(list.slice(from, was.length))];
  }
  // What the module declares that it would have brought first, one after its slot having brought it (see place).
  private firsts<T>(list: readonly T[], of: Lists<T>, by: { fresh: Set<unknown>; own: Map<unknown, number>;
    earlier: (x: T) => boolean }): T[] {
    const key = of.key ?? (x => x), { fresh, own, earlier } = by;
    if (![...own.keys()].some(k => !fresh.has(k))) { return []; }
    if (of.found) {
      return [...new Set((of.own ?? []).filter(x => !fresh.has(key(x))).flatMap(x => {
        const { at, there } = of.found!(x);
        return at && !there && !earlier(at) ? [at] : [];
      }))];
    }
    const there = new Set(of.slot);
    return list.slice(0, of.was.length).filter(x => own.has(key(x)) && !there.has(x) && !earlier(x));
  }
  // The same, each read by its key: a list a join set among what it had (a part's, ModuleExtension).
  private keyed<T>(list: readonly T[], of: Lists<T>, at: { rank: number }): T[] | undefined {
    const key = of.key ?? (x => x), had = new Set(of.was.map(key)), there = new Set(of.slot.map(key));
    const own = new Map((of.own ?? []).map((x, i) => [key(x), i])), earlier = (x: T) => this.earlier(key(x), at.rank);
    const moves = (x: T) => !had.has(key(x)) || (own.has(key(x)) && !there.has(key(x)) && !earlier(x));
    // In the order the module declares them, as the world whole took them in.
    const added = list.filter(moves).map((x, i) => ({ x, i: own.get(key(x)) ?? i })).sort((a, b) => a.i - b.i)
      .map(a => a.x);
    if (!added.length) { return undefined; }
    const kept = list.filter(x => !moves(x)), from = kept.findLastIndex(x => there.has(key(x)) || earlier(x)) + 1;
    for (const x of added) { this.ranks.set(key(x), at.rank); }
    const order = [...kept.slice(0, from), ...added, ...kept.slice(from)];
    return order.every((x, i) => x === list[i]) ? undefined : order;
  }
}

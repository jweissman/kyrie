import type { Call, Change, Entity, Module, Predicate, WorldRule } from './module';
import { ModuleWriter } from './module-writer';
import { WorldConstructs } from './world-constructs';

type Way = { id: string; ends: [string, string]; both: boolean };
// What a law says of the ways of every place under it, in the words a Passage says it of itself (OR-10605).
export type LawSpec = NonNullable<Entity['law']>;

// A kind of place has laws of its own: `Entity showground: law "…" opening when pitchedAt(?place) "…".`, and every
// place it is asserted of (`Initially Assert law(ring, showground).`), and all within that, is under it. What it says
// holds in each way with an end there, wherever in the module's files the way is written: lowered, once they are
// joined, into what the way would have said for itself (WorldConstructs.passage), so nothing that reads a way knows
// of laws. A way's own word stands where it speaks: one that needs something of its own, or is one way, is not made
// to need another or turned round; and both its own opening and its law's must hold. Of two laws that need something,
// the first declared is asked. A way joined from another module, or made in play, is not under it.
export class WayLaws {
  // The place a way is under the law at, in the law's conditions.
  static readonly place = '?place';
  // part: a part of a module, whose places may be its host's.
  static lower(module: Module, part = false): Module {
    const laws = module.entities.filter(e => e.law);
    if (!laws.length) { return module; }
    let out = { ...module, entities: module.entities.map(({ law: _law, ...e }) => e as Entity) };
    delete out.sites;
    for (const { id, law } of laws) {
      const under = this.under(module, id);
      if (!under.size && !part) {
        throw new Error(`Law ${id} says what its ways are, and no place is under it (Initially Assert law(place, ${id}).)`);
      }
      for (const way of this.ways(module)) {
        const inside = way.ends.filter(e => under.has(e));
        if (inside.length) { out = this.laid(out, way, law!, inside); }
      }
    }
    // `Rules settle.` is said of every rule of the module's (ModuleMade), these among them.
    return module.rules?.length && module.rules.every(r => r.settles)
      ? { ...out, rules: out.rules!.map(r => r.settles ? r : { ...r, settles: true }) } : out;
  }
  // Every place the law is asserted of, and all within each.
  private static under(module: Module, law: string): Set<string> {
    const held = new Set(module.initial.filter(c =>
      c.kind === 'assert' && c.call.name === 'law' && c.call.args[1] === law).map(c => c.call.args[0]!));
    return held.size ? new Set(module.entities.filter(e => this.line(module, e.id).some(p => held.has(p.id)))
      .map(e => e.id)) : held;
  }
  private static laid(module: Module, way: Way, law: LawSpec, inside: string[]): Module {
    const needed = this.needed(module, way, law, inside), fallen = this.falls(needed, way, law);
    return law.openings ? this.opened(fallen, way, law.openings, inside) : fallen;
  }
  private static line(module: Module, place: string): Entity[] {
    const out: Entity[] = [];
    for (let e = module.entities.find(x => x.id === place); e && !out.includes(e);) {
      const parent: string | undefined = e.space?.parent;
      out.push(e); e = parent ? module.entities.find(x => x.id === parent) : undefined;
    }
    return out;
  }
  private static ways(module: Module): Way[] {
    const by = new Map<string, Way>();
    for (const { kind, call } of module.initial) {
      if (kind !== 'assert' || call.name !== 'connects') { continue; }
      const [id, from, to] = call.args as [string, string, string], way = by.get(id);
      if (way) { way.both = true; } else { by.set(id, { id, ends: [from, to], both: false }); }
    }
    return [...by.values()];
  }
  // Needed either way, or only by whoever crosses into the kind of place or out of it (going to drowned, from drowned).
  private static needed(module: Module, way: Way, law: LawSpec, inside: string[]): Module {
    const { needs, into } = law;
    const said = new Set(module.initial.filter(c => c.call.args[0] === way.id).map(c => c.call.name));
    let out: Change[] = said.has('needs') ? [] : (needs ?? []).map(n => this.fact('needs', way.id, n));
    if (into && inside.length === 1 && !said.has('needsInto')) {
      const end = into.to ? inside[0]! : way.ends.find(e => e !== inside[0])!;
      out = [...out, ...into.needs.map(n => this.fact('needsInto', way.id, end, n))];
    }
    return out.length ? { ...module, initial: [...module.initial, ...out] } : module;
  }
  // One way down: a way written both ways goes only to its lower end (Place … 1 down), but while what the law excepts
  // holds of that end, which goes up too. Between two as deep as each other nothing falls.
  private static falls(module: Module, way: Way, { falls }: LawSpec): Module {
    const [a, b] = way.ends, down = this.depth(module, b) - this.depth(module, a);
    if (!falls || !way.both || !down) { return module; }
    const [upper, lower] = down > 0 ? [a, b] : [b, a], up = this.fact('connects', way.id, lower, upper);
    const initial = module.initial.filter(c => !(c.kind === 'assert' && this.same(c.call, up.call)));
    if (!falls.unless) { return { ...module, initial }; }
    const lifted = this.at(falls.unless, lower), rises = up.call;
    const crossing: Predicate = { kind: 'call', name: 'enRoute', args: ['?crosser', way.id] };
    const rules: WorldRule[] = [
      { id: `${way.id}__rises`, when: this.and(lifted, this.not(rises)), effects: [up], upkeep: true },
      { id: `${way.id}__falls`, when: this.and(this.not(lifted), this.and(rises, this.not(crossing))),
        effects: [{ kind: 'retract', call: rises }], upkeep: true }];
    return { ...module, initial, rules: [...module.rules ?? [], ...rules] };
  }
  private static depth(module: Module, place: string): number {
    return this.line(module, place).find(e => e.space?.depth !== undefined)?.space?.depth ?? 0;
  }
  // Its law's openings before its own, each shut in its own words while those before it hold (WPC-05).
  private static opened(module: Module, way: Way, openings: NonNullable<LawSpec['openings']>, ends: string[]): Module {
    const rules = module.rules ?? [], mine = `${way.id}__opens`, own = rules.find(r => r.id === mine)?.when;
    const laws = openings.map(o => ({ ...o, when: this.ofAll(o.when, ends) }));
    const all = laws.map(o => o.when).reduce((l, r) => this.and(l, r));
    const hidden = module.initial.find(c => c.call.name === 'revealedBy' && c.call.args[0] === way.id)?.call.args[1];
    // Its own opening's rules and words, if it has any, now wait on its law's too (WorldConstructs.opening).
    const when = own?.kind === 'and' ? this.and(all, own.left) : all;
    const shut = new RegExp(`^${way.id}__shut\\d*$`);
    const rest = { ...module, rules: rules.filter(r => ![mine, `${way.id}__shuts`].includes(r.id)),
      initial: [...module.initial],
      observations: (module.observations ?? []).map(o => shut.test(o.id) ? { ...o, when: this.and(all, o.when) } : o) };
    WorldConstructs.opens(rest, way.id, when, !own);
    WorldConstructs.shut(rest, way.id, laws, { hidden, law: true });
    return rest;
  }
  // Asked of each end under the law, and once where it asks nothing of the place.
  private static ofAll(when: Predicate, ends: string[]): Predicate {
    const each = new Map(ends.map(e => this.at(when, e)).map(p => [JSON.stringify(p), p]));
    return [...each.values()].reduce((l, r) => this.and(l, r));
  }
  private static at(p: Predicate, place: string): Predicate {
    return ModuleWriter.conditionCalls(p, c => ({ ...c, args: c.args.map(a => a === this.place ? place : a) }));
  }
  private static same(a: Call, b: Call): boolean { return a.name === b.name && a.args.join() === b.args.join(); }
  private static fact(name: string, ...args: string[]): Change {
    return { kind: 'assert', call: { kind: 'call', name, args } };
  }
  private static and(left: Predicate, right: Predicate): Predicate { return { kind: 'and', left, right }; }
  private static not(value: Predicate): Predicate { return { kind: 'not', value }; }
}

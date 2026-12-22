import { KyrBound } from './kyr-bound';
import { PlaceFacts } from './place-facts';
import { WorldMade } from './world-made';
import type { Change, Entity, Module, Operator } from './module';
import type { Making } from './world-definition';

// "Make { Place shelter "a lean-to" is room within site. Assert shelters(shelter, site). }" in what an act does
// (OR-10482, its seventh step): places, ways and things that are in the world once it is done, and were not. Each is
// declared as a module declares one, by the same construct (ModuleDeclarations.declare), so that what holds of it is
// what would hold had it been there from the start; what it is called there is the making's own name for it, known to
// the declarations beside it and to nobody else, so an act that would find it again says so (Assert shelters(shelter,
// site)), and is asked after by that. Lowered to a count of the act's own, how often it has been done with what it was
// done with, and what comes with each (Change.makes), which the World brings in as the count is made (WorldMade).
type Field = { field: string; value: unknown };
type Declares = (within: Module, field: Field) => void;
type Written = Change & { written?: Field[] };
export class Makings {
  // As it is parsed: what it declares, to be lowered with the act it is in, which alone knows its own name.
  static written(fields: Field[]): Written {
    return { kind: 'increase', call: { kind: 'call', name: 'make', args: [] }, value: { kind: 'number', value: 1 },
      written: fields };
  }
  // An act's (or a topic's) as it is declared. declare: how a module declares one thing (ModuleDeclarations.declare).
  static act(module: Module, action: Operator, declare: Declares): Operator {
    const at = { module, action, declare, made: 0 };
    if ([...action.success, ...action.failure].some((c: Written) => c.written)) {
      action.success = action.success.map(c => this.lowered(at, c));
      action.failure = action.failure.map(c => this.lowered(at, c));
    }
    return action;
  }
  private static lowered(at: { module: Module; action: Operator; declare: Declares; made: number },
    c: Written): Change {
    if (!c.written) { return c; }
    const { module, action, declare } = at, { written, ...count } = c, parameters = action.parameters ?? [];
    const name = `${action.id}_made${at.made++ ? at.made : ''}`;
    const makes = this.making(module, `Act ${action.id}`, written, { declare, given: parameters.map(p => p.name) });
    module.measures.push({ name, types: parameters.map(p => p.type), exclusive: false, private: true });
    return { ...count, call: { kind: 'call', name, args: parameters.map(p => p.name) }, makes };
  }
  // Written in what is no act: whatever happens of itself could make a thing at every watch, and nobody did it.
  static onlyActs(module: Module, from: number): void {
    const rule = module.rules?.slice(from).find(r => r.effects.some((c: Written) => c.written));
    if (rule) { throw new Error(`Rule ${rule.id}: Make is what an act does (On success, On failure, On discuss)`); }
  }
  private static making(module: Module, act: string, fields: Field[],
    { declare, given }: { declare: Declares; given: string[] }): Making {
    const own = new Set<string>(), at: Module = { ...module, entities: [], relations: [], measures: [], queries: [],
      initial: [], actions: [], rules: [], observations: [], objectives: [], kinds: [] };
    for (const f of fields) {
      if (f.field === 'fact') { at.initial.push(f.value as Change); continue; }
      const { id } = f.value as Entity;
      if (f.field === 'person' || ['group', 'member'].includes((f.value as Entity).type)) {
        throw new Error(`${act} makes ${id}, a person: people are not made in play yet, only places, ways and things. `
          + 'Someone declared nowhere can be brought in (Bring)');
      }
      if (own.has(id) || given.includes(id)) { throw new Error(`${act} makes ${id}, which it already calls something else`); }
      own.add(id); declare(at, f);
    }
    const others = at.entities.filter(e => !own.has(e.id));
    const more = [at.relations, at.measures, at.queries, at.actions, at.rules!, at.observations!, at.objectives!]
      .some(list => list.length) || others.some(e => !['waykind', 'itemkind'].includes(e.type))
      || at.entities.some(e => e.roles);
    if (more) {
      throw new Error(`${act} makes something with more to it than its name, where it is and what holds of it (a State, a `
        + 'Change, an opening, words of its own), which is not made in play yet: say it by a rule or an observation of '
        + 'what the act asserts');
    }
    // What kind of way or of thing it is, is the module's to say, as for one it declares.
    for (const e of others) { if (!module.entities.some(o => o.id === e.id)) { module.entities.push(e); } }
    const named = Object.fromEntries([...own].map(id => [id, WorldMade.mark + id]));
    const makes = WorldMade.through({ entities: at.entities.filter(e => own.has(e.id)), changes: at.initial },
      id => named[id] ?? id, c => KyrBound.change(c, named));
    if (!makes.entities.length) { throw new Error(`${act} makes nothing: write what holds as it is done without Make`); }
    return makes;
  }
  // Each of a module's makings, wherever it is written.
  static of(module: Module): Making[] {
    return module.actions.flatMap(a => [...a.success, ...a.failure]).flatMap(c => c.makes ?? []);
  }
  // The names of its own, and of what kind each is, beside those it is given (an act's parameters).
  static names(m: Making, given: Record<string, string> = {}): Record<string, string> {
    return { ...given, ...Object.fromEntries(m.entities.map(e => [e.id, e.type])) };
  }
  // The ids it needs to be something: where it is, what a sight of it waits on, whom its name names.
  static asked(m: Making): string[] {
    return m.entities.flatMap(e => [...e.space?.parent ? [e.space.parent] : [], ...e.alias ? [e.alias.until] : [],
      ...this.named(e.name)]);
  }
  private static named(name: string): string[] { return [...name.matchAll(/\{(\+?\w+)\}/g)].map(n => n[1]!); }
  // Checked as the module is (ModuleCompiler), which finds each id's type: what it is within is a place, that may hold
  // it where that place is known.
  static check(m: Making, types: Record<string, string | undefined>, place: (id: string) => Entity | undefined): void {
    for (const e of m.entities) {
      const parent = e.space?.parent, called = e.id.slice(WorldMade.mark.length);
      if (parent && types[parent] !== 'place') { throw new Error(`${called} is made within ${parent}, which is no place`); }
      const at = parent ? m.entities.find(o => o.id === parent) ?? place(parent) : undefined;
      if (at?.space && !PlaceFacts.holds(at.space.kind, e.space!.kind)) {
        throw new Error(`${called} is a ${e.space!.kind}, and cannot be within ${at.name}, a ${at.space.kind}`);
      }
      if (e.alias && types[e.alias.until] !== 'fact') {
        throw new Error(`${called} is seen as "${e.alias.name}" until ${e.alias.until}, which is not a fact`);
      }
      const unknown = this.named(e.name).find(n => !types[n]);
      if (unknown) { throw new Error(`${called} is named by ${unknown}, which is nothing here`); }
    }
  }
  // A fault in what holds of it, its own names as they are written.
  static said(error: unknown): unknown {
    return error instanceof Error ? new Error(error.message.replace(/\+(?=[a-z])/g, ''), { cause: error }) : error;
  }
  // As it is written (ModuleWriter): each thing as an entity, its facts beside it; entity and change: as they are.
  static text(m: Making, entity: (e: Entity) => string, change: (c: Change) => string): string {
    const plain = WorldMade.through(m, id => id.replace(WorldMade.mark, ''), c => this.unmarked(c));
    return `Make { ${[...plain.entities.map(e => entity(e).trim()), ...plain.changes.map(change)].join(' ')} }`;
  }
  private static unmarked(c: Change): Change {
    return KyrBound.change(c, Object.fromEntries(c.call.args.map(a => [a, a.replace(WorldMade.mark, '')])));
  }
}

import { type Call, type Module, type Moved, type Predicate, type Wanted, Bearing, ModuleWriter } from 'kyr-lang';
import { Handing } from './handing';
import { ProcessMemo } from './process-memo';

// One thing a rule or an act brings about, by where its rule or act stands in its module's list.
type Brings = Pick<Moved, 'call' | 'way'> & { at: number };
type Rule = NonNullable<Module['rules']>[number];
type ByName = ReadonlyMap<string, readonly Brings[]>;

// What a module's rules and acts bring about, by the name of what is moved: read once for a module, for every aim that
// asks. Each aim had gone through every rule and act of the world for itself, 9 ms an aim on a world of 1,500 acts, and
// again for each as the world grew: a tenth of what a page took to build.
export class Bringing {
  // An act's call with its own parameters (actor, site) as the unknowns they are.
  static free<C extends Call>(params: ReadonlySet<string>, c: C): C {
    return { ...c, args: c.args.map(x => params.has(x) ? `?${x}` : x) };
  }
  // Whether a call names what it is of (its last argument), not only who.
  static named(c: Call): boolean { return !(c.args.at(-1) ?? '?').startsWith('?'); }
  // The rules that bring about any of these, in the module's order, each with those it does. A rule makes so what it
  // asserts, and what it teaches.
  static rules(module: Module, wanted: readonly Wanted[]): [number, Wanted[]][] {
    return this.met(ProcessMemo.of(module, 'rules bring',
      () => this.byName(ProcessMemo.each('what a rule brings', module.rules ?? [], rule => this.made(rule)))), wanted);
  }
  private static made(rule: Rule): Pick<Moved, 'call' | 'way'>[] {
    return [...Handing.with(Bearing.moved(rule.effects)),
      ...rule.teaches ? [{ call: ModuleWriter.call('knows', '?k', rule.teaches), way: 'up' as const }] : []];
  }
  // What a rule asks, of the very things it is wanted for, each with those wants of it. A rule written of any thing (a
  // lock opened by art: a change of it that wants lockwork, from the state it is in) had asked after any thing at all:
  // the hanged men to be cut down from their rail, every act of the world that changes the state of anything would have
  // furthered it, and nothing was ever waited for (OR-12845).
  static asked(rule: Rule, wanted: readonly Wanted[]): [Predicate, Wanted[]][] {
    const each = new Map<string, [Predicate, Wanted[]]>();
    for (const w of wanted) {
      const by = this.made(rule).find(m => this.meets(m.call, w) && Bearing.with(w, m));
      const of = new Map(by?.call.args.flatMap((x, i) => x.startsWith('?') && !w.args[i]!.startsWith('?')
        ? [[x, w.args[i]!] as const] : []));
      const key = [...of].join(' '), had = each.get(key);
      if (had) { had[1].push(w); continue; }
      each.set(key, [of.size ? ModuleWriter.conditionCalls(rule.when,
        c => ({ ...c, args: c.args.map(x => of.get(x) ?? x) })) : rule.when, [w]]);
    }
    return [...each.values()];
  }
  // The acts that do: only one that brings about this very thing (a fact, a place, a thing named), never one that tells
  // anyone anything ("knows(?actor, ?statement)"), which had made every fact a priest could tell the aim's.
  static acts(module: Module, wanted: readonly Wanted[]): [number, Wanted[]][] {
    return this.met(ProcessMemo.of(module, 'acts bring', () => this.byName(ProcessMemo.each('what an act brings',
      module.actions, act => {
      const params = new Set((act.parameters ?? []).map(x => x.name));
      return Handing.with(Bearing.moved(act.success)).map(({ call, way }) => ({ call: this.free(params, call), way }))
        .filter(c => this.named(c.call));
    }))), wanted);
  }
  // The acts, by where they stand, that bring one thing about for whoever does them: of theirs too (`Assert
  // potReady(actor)`), which acts leaves out as naming nothing.
  static done(module: Module, who: string, wanted: Wanted): number[] {
    return this.met(ProcessMemo.of(module, `acts bring|${who}`, () => this.byName(ProcessMemo.each(`what an act brings ${who}`,
      module.actions, act => {
      const [doer, ...rest] = (act.parameters ?? []).map(x => x.name), others = new Set(rest);
      return Handing.with(Bearing.moved(act.success)).map(({ call, way }) => ({ way,
        call: this.free(others, { ...call, args: call.args.map(x => (x === doer ? who : x)) }) }))
        .filter(c => this.named(c.call));
    }))), [wanted]).map(([at]) => at);
  }
  private static byName(each: readonly (readonly Pick<Moved, 'call' | 'way'>[])[]): ByName {
    const by = new Map<string, Brings[]>();
    each.forEach((moved, at) => {
      for (const { call, way } of moved) {
        const some = by.get(call.name);
        if (some) { some.push({ at, call, way }); } else { by.set(call.name, [{ at, call, way }]); }
      }
    });
    return by;
  }
  private static met(by: ByName, wanted: readonly Wanted[]): [number, Wanted[]][] {
    const met = new Map<number, Wanted[]>();
    for (const w of wanted) {
      for (const b of by.get(w.name) ?? []) {
        const had = met.get(b.at);
        if (had?.at(-1) === w || !this.meets(b.call, w) || !Bearing.with(w, b)) { continue; }
        if (had) { had.push(w); } else { met.set(b.at, [w]); }
      }
    }
    return [...met].sort(([a], [b]) => a - b);
  }
  // The relations that hold one thing at a time, so that one made so makes the last so no longer (a state); never where
  // somebody stands.
  static single(module: Module): ReadonlySet<string> {
    return ProcessMemo.of(module, 'single', () => new Set(module.relations
      .filter(r => r.exclusive && r.name !== 'at').map(r => r.name)));
  }
  // Whether two calls are of the same thing, an unknown of either standing for anything.
  static meets(a: Call, b: Call): boolean {
    return a.name === b.name && a.args.length === b.args.length
      && a.args.every((x, i) => x === b.args[i] || x.startsWith('?') || b.args[i]!.startsWith('?'));
  }
}

import { type Call, type Module, type Predicate, ModuleWriter } from 'kyr-lang';
import { ProcessMemo } from './process-memo';

// What a process waits on; and, for each call a rule or an act away, what of its own that would bring about.
export interface Waited { calls: Call[]; toward: Map<Call, Call[]> }

// What a condition waits on, read of a module's rules and acts as they are written: nothing here reads a world.
export class ProcessNeeds {
  // What it waits on, call by call, and a rule away what makes it so (the herbs given the fever's mother are
  // kept, and a rule doses the child); never where the company is, nor what is in the purse, which every way and
  // every torch changes. Read once for each process of a module.
  static of(module: Module, id: string, when: Predicate): Waited {
    return ProcessMemo.of(module, `waits|${id}`, () => this.read(module, when));
  }
  private static read(module: Module, when: Predicate): Waited {
    const wanted = this.reads(when), toward = new Map<Call, Call[]>();
    // A rule makes so what it asserts, and what it teaches: the ruts followed, a rule tells the cart found (what the
    // father's aim waits on), and following them had been the aim's only by being a thing at the road it names.
    // Not a rule for what it does to the purse or where anyone is, which every way and every reward changes: every rule
    // that pays a coin had been the debt's (the old man brought home pays one), and asking him along had been the
    // debt's gold at the inn (M21's playability list, PL-21).
    const read = wanted.filter(w => !['at', 'quantity'].includes(w.name));
    for (const rule of module.rules ?? []) {
      const taught = rule.teaches ? [ModuleWriter.call('knows', '?k', rule.teaches)] : [];
      const brought = [...rule.effects.flatMap(c => c.call ? [c.call] : []), ...taught];
      const met = read.filter(w => brought.some(c => this.meets(c, w)));
      if (met.length) { this.step(toward, this.reads(rule.when), met); }
    }
    this.byActs(module, read, toward);
    // One who is to travel with the company is first willing to (people.kyr's recruit): asked along, they are the step.
    // A house's heir sent to the inn to hire a crew had been told there that nothing would further it, beside a
    // traveller who would have come for the asking (OR-10931).
    for (const w of read.filter(x => x.name === 'travelsWith')) {
      this.step(toward, [ModuleWriter.call('willing', ...w.args)], [w]);
    }
    // And one who is to come home (people.kyr's brought_home) first comes along: a shepherd's boy untied in the hobs'
    // pit, his mother waiting, had been asked all he knew and left there, the gold out of the pit and down again, for
    // nobody was led to say "Come with me" (OR-11106).
    for (const w of [...read, ...toward.keys()].filter(x => x.name === 'cameHome' && this.named(x))) {
      this.step(toward, [ModuleWriter.call('following', w.args[0]!, '?company')], [w]);
    }
    const calls = [...wanted, ...toward.keys()].filter(c => !['at', 'quantity'].includes(c.name));
    return { calls, toward };
  }
  // And an act that brings it about, for what it needs to be known, been to or held first: the lettered flag
  // pressed lifts it, and pressing it wants the letters known, which are found by searching where they are cut; the
  // gold had had nothing to go by under the flag but rooms not yet been to (the first quarter hour's census, 19
  // November). One step back, and only those: what any act needs besides (to be awake, here, able) is no lead.
  // A fact seen or told somewhere is waited on there (ProcessWaits.learned), never by the act's other way round to it.
  private static byActs(module: Module, read: Call[], toward: Map<Call, Call[]>) {
    const taught = new Set([...module.observations ?? [], ...module.rules ?? []].flatMap(o => o.teaches ?? []));
    const direct = read.filter(w => !(w.name === 'knows' && taught.has(w.args.at(-1) ?? '')));
    for (const act of module.actions ?? []) {
      const free = this.free.bind(this, new Set((act.parameters ?? []).map(x => x.name)));
      // Only an act that brings about this very thing (a fact, a place, a thing named), never one that tells anyone
      // anything ("knows(?actor, ?statement)"), which had made every fact a priest could tell the aim's.
      const met = direct.filter(w => act.success.some(c => c.call && this.named(free(c.call))
        && this.meets(free(c.call), w)));
      if (met.length) {
        this.step(toward, this.reads(act.requires).filter(c => ['knows', 'been', 'carries'].includes(c.name)).map(free)
          .filter(c => this.named(c)), met);
      }
    }
  }
  private static step(toward: Map<Call, Call[]>, needs: Call[], brought: Call[]) {
    for (const c of needs) { toward.set(c, [...toward.get(c) ?? [], ...brought]); }
  }
  // Whether a call names what it is of (its last argument), not only who.
  private static named(c: Call): boolean { return !(c.args.at(-1) ?? '?').startsWith('?'); }
  // An act's call with its own parameters (actor, site) as the unknowns they are.
  private static free(params: Set<string>, c: Call): Call {
    return { ...c, args: c.args.map(x => params.has(x) ? `?${x}` : x) };
  }
  // Whether two calls are of the same thing, an unknown of either standing for anything.
  static meets(a: Call, b: Call): boolean {
    return a.name === b.name && a.args.length === b.args.length
      && a.args.every((x, i) => x === b.args[i] || x.startsWith('?') || b.args[i]!.startsWith('?'));
  }
  // Every call a condition reads.
  static reads(p: Predicate): Call[] {
    const into: Call[] = [];
    ModuleWriter.conditionCalls(p, call => { into.push(call); return call; });
    return into;
  }
  // A condition's parts under its ands.
  static conjuncts(p: Predicate | undefined): Predicate[] {
    return !p ? [] : p.kind === 'and' ? [...this.conjuncts(p.left), ...this.conjuncts(p.right)] : [p];
  }
  // The calls a condition needs to hold, not under a "not".
  static atoms(e: Predicate): Call[] {
    if (e.kind === 'call') { return [e]; }
    return e.kind === 'and' ? [...this.atoms(e.left), ...this.atoms(e.right)] : [];
  }
}

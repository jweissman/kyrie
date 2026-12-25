import { type Call, type Module, type Predicate, type Wanted, type Way, Bearing, ModuleWriter } from 'kyr-lang';
import { ProcessMemo } from './process-memo';

// What a process waits on; and, for each call a rule or an act away, what of its own that would bring about.
// Each by the way that would bring it on (Bearing): met, an aim's condition holds no more.
export interface Waited { calls: Wanted[]; toward: Map<Wanted, Wanted[]> }

// What a condition waits on, read of a module's rules and acts as they are written: nothing here reads a world.
export class ProcessNeeds {
  // What it waits on, call by call, and a rule away what makes it so (the herbs given the fever's mother are
  // kept, and a rule doses the child); never where the company is, nor what is in the purse, which every way and
  // every torch changes. Read once for each process of a module.
  // way: an aim is met as its condition ends (down); a situation read as one, as its incidents' come to hold (up).
  static of(module: Module, id: string, when: Predicate, way: Way): Waited {
    return ProcessMemo.of(module, `waits|${id}`, () => this.read(module, when, way));
  }
  private static read(module: Module, when: Predicate, way: Way): Waited {
    const wanted = this.asked(module, when, way), toward = new Map<Wanted, Wanted[]>();
    // An aim that may end in more ways than one may end badly, and which is which is not said: what would bring one of
    // its ends about by a rule is waited on either way (the votes that carry the sale of a plot, and those against).
    const sure = way === 'up' || new Set(wanted.filter(w => w.way === 'up').map(w => w.name)).size < 2;
    // A rule makes so what it asserts, and what it teaches: the ruts followed, a rule tells the cart found (what the
    // father's aim waits on), and following them had been the aim's only by being a thing at the road it names.
    // Not a rule for what it does to the purse or where anyone is, which every way and every reward changes: every rule
    // that pays a coin had been the debt's (the old man brought home pays one), and asking him along had been the
    // debt's gold at the inn (M21's playability list, PL-21).
    const read = wanted.filter(w => !['at', 'quantity'].includes(w.name));
    for (const rule of module.rules ?? []) {
      const taught = rule.teaches ? [{ call: ModuleWriter.call('knows', '?k', rule.teaches), way: 'up' as const }] : [];
      const brought = [...Bearing.moved(rule.effects), ...taught];
      const met = read.filter(w => brought.some(c => this.meets(c.call, w) && Bearing.with(w, c)));
      if (met.length) {
        this.step(toward, Bearing.asked(rule.when).map(c => sure ? c : { ...c, way: undefined }), met);
      }
    }
    this.byActs(module, read, toward);
    // One who is to travel with the company is first willing to (people.kyr's recruit): asked along, they are the step.
    // A house's heir sent to the inn to hire a crew had been told there that nothing would further it, beside a
    // traveller who would have come for the asking (OR-10931).
    for (const w of read.filter(x => x.name === 'travelsWith' && x.way !== 'down')) {
      this.step(toward, [{ ...ModuleWriter.call('willing', ...w.args), way: 'up' }], [w]);
    }
    // And one who is to come home (people.kyr's brought_home) first comes along: a shepherd's boy untied in the hobs'
    // pit, his mother waiting, had been asked all he knew and left there, the gold out of the pit and down again, for
    // nobody was led to say "Come with me" (OR-11106).
    for (const w of [...read, ...toward.keys()].filter(x => x.name === 'cameHome' && x.way !== 'down' && this.named(x))) {
      this.step(toward, [{ ...ModuleWriter.call('following', w.args[0]!, '?company'), way: 'up' }], [w]);
    }
    const calls = [...wanted, ...toward.keys()].filter(c => !['at', 'quantity'].includes(c.name));
    return { calls, toward };
  }
  // Its own condition, the conditions it names read through. But an aim's guard is left by its name: a condition asked
  // beside something still to be done (`drained(party) and not lifted(grate)`) says when the aim holds, not what it is
  // for. The guard undone, the aim is gone and nothing is done, so that is no step: the mill's grating to be lifted,
  // the gold had gone to paying Morrow off (OR-11288).
  private static asked(module: Module, when: Predicate, way: Way): Wanted[] {
    const named = this.namedConditions(module), parts = this.conjuncts(when);
    const guarded = way === 'down' && parts.some(p => p.kind === 'not');
    return parts.flatMap(p => Bearing.asked(p, way, guarded && p.kind !== 'not' ? [] : named));
  }
  // The conditions its module names, read through to what they say (OR-11288). Not one that looks for whoever or
  // whatever answers (a potion in anybody's pack: memberOf(?m, party)), of which anyone who joined and anything taken
  // up would be a step; nor what is carried, which is waited on by that name (ProcessWaiting).
  private static namedConditions(module: Module) {
    return module.queries.filter(q => q.name !== 'carries'
      && !Bearing.asked(q.body).some(c => c.args.some(x => x.startsWith('?'))));
  }
  // And an act that brings it about, for what it needs to be known, been to or held first: the lettered flag
  // pressed lifts it, and pressing it wants the letters known, which are found by searching where they are cut; the
  // gold had had nothing to go by under the flag but rooms not yet been to (the first quarter hour's census, 19
  // November). One step back, and only those: what any act needs besides (to be awake, here, able) is no lead.
  // A fact seen or told somewhere is waited on there (ProcessWaits.learned), never by the act's other way round to it.
  private static byActs(module: Module, read: Wanted[], toward: Map<Wanted, Wanted[]>) {
    const taught = new Set([...module.observations ?? [], ...module.rules ?? []].flatMap(o => o.teaches ?? []));
    const direct = read.filter(w => !(w.name === 'knows' && taught.has(w.args.at(-1) ?? '')));
    for (const act of module.actions ?? []) {
      const free = this.free.bind(this, new Set((act.parameters ?? []).map(x => x.name)));
      // Only an act that brings about this very thing (a fact, a place, a thing named), never one that tells anyone
      // anything ("knows(?actor, ?statement)"), which had made every fact a priest could tell the aim's.
      const met = direct.filter(w => Bearing.moved(act.success).some(c => this.named(free(c.call))
        && this.meets(free(c.call), w) && Bearing.with(w, c)));
      if (met.length) {
        this.step(toward, Bearing.asked(act.requires).filter(c => ['knows', 'been', 'carries'].includes(c.name)).map(free)
          .filter(c => this.named(c)), met);
      }
    }
  }
  private static step(toward: Map<Wanted, Wanted[]>, needs: Wanted[], brought: Wanted[]) {
    for (const c of needs) { toward.set(c, [...toward.get(c) ?? [], ...brought]); }
  }
  // Whether a call names what it is of (its last argument), not only who.
  private static named(c: Call): boolean { return !(c.args.at(-1) ?? '?').startsWith('?'); }
  // An act's call with its own parameters (actor, site) as the unknowns they are.
  private static free<C extends Call>(params: Set<string>, c: C): C {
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

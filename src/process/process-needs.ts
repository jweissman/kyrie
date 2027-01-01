import { type Call, type Module, type Objective, type Predicate, type Query, type Wanted, type Way, Bearing,
  KyrObjectives, ModuleWriter, QueryIndex, SaidOut } from 'kyr-lang';
import { Bringing } from './bringing';
import { Givens } from './givens';
import { type Asks, NeedsKept } from './needs-kept';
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
  static of(module: Module, of: Objective, way: Way): Waited {
    return ProcessNeeds.kept.of(module, of, asks => this.read(module, of, way, asks));
  }
  private static readonly kept = new NeedsKept<Waited>();
  private static read(module: Module, of: Objective, way: Way, asks: Asks): Waited {
    const wanted = this.asked(module, of, way), toward = new Map<Wanted, Wanted[]>();
    // An aim that may end in more ways than one may end badly, and which is which is not said: what would bring one of
    // its ends about by a rule is waited on either way (the votes that carry the sale of a plot, and those against).
    const sure = way === 'up' || new Set(wanted.filter(w => w.way === 'up').map(w => w.name)).size < 2;
    // A rule makes so what it asserts, and what it teaches: the ruts followed, a rule tells the cart found (what the
    // father's aim waits on), and following them had been the aim's only by being a thing at the road it names.
    // Not a rule for what it does to the purse or where anyone is, which every way and every reward changes: every rule
    // that pays a coin had been the debt's (the old man brought home pays one), and asking him along had been the
    // debt's gold at the inn (M21's playability list, PL-21).
    const read = wanted.filter(w => !['at', 'quantity'].includes(w.name));
    asks.rules = read;
    for (const [at, met] of Bringing.rules(module, read)) {
      for (const [when, wants] of Bringing.asked(module.rules![at]!, met)) {
        const given = this.conjuncts(when);
        for (const c of Givens.asks(module, given)) { asks.given.push(c); }
        if (!Givens.allow(module, given)) { continue; }
        this.step(toward, Bearing.asked(when, 'up', name => this.named(module, name))
          .filter(c => !wants.some(w => this.undoes(c, w))).map(c => sure ? c : { ...c, way: undefined }), wants);
      }
    }
    const placed = this.placed(of, wanted);
    this.byActs(module, [...read, ...placed], toward, asks);
    // One who is to travel with the company is first willing to (people.kyr's recruit): asked along, they are the step.
    // A house's heir sent to the inn to hire a crew had been told there that nothing would further it, beside a
    // traveller who would have come for the asking (OR-10931).
    for (const w of read.filter(x => x.name === 'travelsWith' && x.way !== 'down')) {
      this.step(toward, [{ ...ModuleWriter.call('willing', ...w.args), way: 'up' }], [w]);
    }
    // And one who is to come home (people.kyr's brought_home) first comes along: a shepherd's boy untied in the hobs'
    // pit, his mother waiting, had been asked all he knew and left there, the gold out of the pit and down again, for
    // nobody was led to say "Come with me" (OR-11106).
    for (const w of [...read, ...toward.keys()].filter(x => x.name === 'cameHome' && x.way !== 'down' && Bringing.named(x))) {
      this.step(toward, [{ ...ModuleWriter.call('following', w.args[0]!, '?company'), way: 'up' }], [w]);
    }
    const calls = [...wanted, ...toward.keys()].filter(c => !['at', 'quantity'].includes(c.name));
    return { calls: [...placed, ...calls], toward };
  }
  // Somebody's being in a place, where that is what the aim is for (until …): waited on by the acts that take them
  // there (OR-12077). By no rule, for those that move everyone alike (whoever follows, whoever keeps hours) would make
  // every step of anyone's the aim's.
  private static placed(of: Objective, wanted: readonly Wanted[]): Wanted[] {
    return !of.until ? [] : wanted.filter(w => w.name === 'at' && w.way !== 'down' && Bringing.named(w)
      && !w.args[0]!.startsWith('?') && !['party', 'actor'].includes(w.args[0]!));
  }
  // Its own condition, the conditions it names read through. But an aim's guard is left alone, named or written out: a
  // condition asked beside something still to be done (`drained(party) and not lifted(grate)`) says when the aim holds,
  // not what it is for. The guard undone, the aim is gone and nothing is done, so that is no step: the mill's grating
  // to be lifted, the gold had gone to paying Morrow off (OR-11288). Where a `not` cannot tell the two apart, its
  // author says what it is for (until …), and that is all that is read (OR-11551).
  private static asked(module: Module, of: Objective, way: Way): Wanted[] {
    const until = !!of.until;
    const parts = this.conjuncts(Bearing.through(KyrObjectives.ending(of), name => this.named(module, name, until)));
    const guarded = way === 'down' && !of.until && parts.some(p => p.kind === 'not');
    return parts.filter(p => !guarded || p.kind === 'not')
      .flatMap(p => Bearing.asked(p, way, name => this.named(module, name, until)));
  }
  // The conditions its module names, read through to what they say (OR-11288, OR-11559); but for what is carried, which
  // is waited on by that name (ProcessWaiting), and for what is held, where that is what the aim is for (until …:
  // Handing). An aim that holds only while a thing is not held is not for having it: the salt-pans' aim is to have
  // Ianto's boat poled down, and two sacks lying on the staithe had taken its gold from him.
  private static named(module: Module, name: string, until = false): Query | undefined {
    return name === 'carries' || (until && name === 'holding') ? undefined : QueryIndex.of(module, name);
  }
  // And an act that brings it about, for what it needs to be known, been to or held first: the lettered flag
  // pressed lifts it, and pressing it wants the letters known, which are found by searching where they are cut; the
  // gold had had nothing to go by under the flag but rooms not yet been to (the first quarter hour's census, 19
  // November). One step back, and only those: what any act needs besides (to be awake, here, able) is no lead.
  // A fact seen or told somewhere is waited on there (ProcessWaits.learned), never by the act's other way round to it.
  private static byActs(module: Module, read: Wanted[], toward: Map<Wanted, Wanted[]>, asks: Asks) {
    const taught = ProcessMemo.of(module, 'taught', () => new Set([...module.observations ?? [], ...module.rules ?? []]
      .flatMap(o => o.teaches ?? [])));
    asks.acts = read;
    const direct = read.filter(w => !(w.name === 'knows' && taught.has(w.args.at(-1) ?? '')));
    for (const [at, met] of Bringing.acts(module, direct)) {
      const act = module.actions[at]!, params = new Set((act.parameters ?? []).map(x => x.name));
      this.step(toward, Bearing.asked(act.requires, 'up', name => this.named(module, name))
        .filter(c => ['knows', 'been', 'carries'].includes(c.name))
        .map(({ rest: _, ...c }) => Bringing.free(params, c)).filter(c => Bringing.named(c)), met);
    }
    this.either(toward);
  }
  // What one way to it asks the company to know, and another asks it not to, neither waits on: a smith was to be told
  // that his boy was dead, and with the boy's last wish known there was one thing to say and without it another. The
  // wish had been waited on, which nobody was left to tell, and nothing at the smithy was gold (OR-14245).
  private static either(toward: Map<Wanted, Wanted[]>): void {
    const known = [...toward.keys()].filter(c => c.name === 'knows');
    for (const c of known.filter(x => known.some(other => this.undoes(other, x)))) { toward.delete(c); }
  }
  // What is wanted ended is never first brought about, though a rule that ends it asks that it be so: a thing that
  // hangs is cut down, and not hung.
  private static undoes(c: Wanted, wanted: Wanted): boolean {
    return !!c.way && c.way === Bearing.turned(wanted.way) && c.name === wanted.name
      && c.args.length === wanted.args.length && c.args.every((x, i) => x === wanted.args[i]);
  }
  private static step(toward: Map<Wanted, Wanted[]>, needs: Wanted[], brought: Wanted[]) {
    for (const c of needs) { toward.set(c, [...toward.get(c) ?? [], ...brought]); }
  }
  // Every call a condition reads.
  static reads(p: Predicate): Call[] {
    const into: Call[] = [];
    ModuleWriter.conditionCalls(p, call => { into.push(call); return call; });
    return into;
  }
  // A condition's parts under its ands, the names an author gave parts of it said out (SaidOut): one named and
  // one written out have the same (OR-11678). A shared word (holding, dark, able) is no author's short for something:
  // it stays the word its readers look for. To be read.
  static parts(module: Module, p: Predicate | undefined): Predicate[] {
    return p ? this.conjuncts(SaidOut.own(module, p)) : [];
  }
  // What would end a condition, by each part it wants not so: a fact, or, a name said out, whatever the name says (not
  // lullday(), that the week's count is not at its sixth day).
  static ends(module: Module, p: Predicate | undefined): Predicate[] {
    return this.parts(module, p).flatMap(x => x.kind === 'not' ? [x.value] : []);
  }
  // A condition's parts under its ands, as they are written.
  static conjuncts(p: Predicate | undefined): Predicate[] {
    return !p ? [] : p.kind === 'and' ? [...this.conjuncts(p.left), ...this.conjuncts(p.right)] : [p];
  }
  // The calls a condition needs to hold, not under a "not".
  static atoms(module: Module, p: Predicate | undefined): Call[] {
    return this.parts(module, p).flatMap(x => x.kind === 'call' ? [x] : []);
  }
}

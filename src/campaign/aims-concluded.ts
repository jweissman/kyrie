import { LineIndex, type Change, type Module, type Objective, type Predicate, type World, type WorldDelta, Bearing,
  ComputedRelations, Delta, KyrObjectives, QueryIndex } from 'kyr-lang';
import type { CombatEvent } from '../model';
import { ModuleMemo } from '../module-memo';
import { ActBrought } from './act-brought';
import type { ActConsequence } from '../record/act-consequence';
import type { Witness } from '../record/told-witness';

// Something the act brought to its end: the place come to for the first time, the milestone, or the module seen
// through (by), what of the record says so (witness), and what it turns on (reads: conditions, a denial after "!").
// there: it meets only an aim that led to where it was done.
interface Reason { by: string; witness: Witness; reads: ReadonlySet<string>; there?: true }
interface Leaf { leaf: Predicate; denied: boolean }
// on: whom and what the act was done to, as it was bound; own: what it writes itself, as its author has it.
export interface Concluding { delta: WorldDelta; combat: readonly CombatEvent[]; on?: readonly string[] | undefined;
  own?: readonly Change[] | undefined; goals?: readonly { id: string; goal: Predicate }[] }

// The aims an act met, and why (OR-11280, OR-11209). Any aim gone in the same act as any milestone's experience had
// been said met, so that one that lapsed as another story was seen through would be; and one met by arriving, which
// earns nothing, never was. An act meets an aim that it ends by bringing to its end the very thing the aim waits on:
// the first coming to a place it holds until the company has been to, or a milestone or a module's goal, its
// experience the company's, that turns on what the aim turned on; or, where the aim led (toward), what it was to find
// out or whom it was to meet (OR-11508: "Ask at Finnan's house after the work", asked, was on no page after, with no
// word). The same learned anywhere else leaves the aim to lapse: nobody asked on the lane after all.
// Where its author says what it is for (until …), it is met as that comes to be so, and by nothing else.
// Or it lapses: what it stood on goes, and what its author says it is for has not come (OR-11552, DR-470); or it is led
// on, where another aim is held now for the same end (OR-12076); or it is put off, where another comes before it
// (OR-13478). The record has which, and by what, and the page reads it there.
// Where its author does not say, its end is the one thing that its condition denies, the rest being its guard
// (`lampFound(keeper) and not lampHung(keeper)`; KyrObjectives.denied, doc/dev/authoring.md): it is met as that comes
// to be so by the act's own doing, and never by the hour alone (ActBrought). A lamp hung, a man brought home and a road
// asked after had each ended with "Your aim is over" and no word of its being done (OR-13180). Of one that denies more
// than one thing, or that ends some other way, neither can be told, and nothing is recorded of it.
export class AimsConcluded {
  static of(company: string, before: World, after: World, act: Concluding): ActConsequence[] {
    const reasons = this.reasons(company, before, after, act);
    const brought = new ActBrought(after.module, act.delta, act.own);
    return (after.module.objectives ?? []).flatMap((o): ActConsequence[] => {
      const denied = o.until ? undefined : KyrObjectives.denied(o);
      if (!(o.until ?? denied ?? reasons.length) || !before.test(o.when) || after.test(o.when)) { return []; }
      // Told where it was followed (AimMet), and in the journal, whichever it was.
      const aim = { kind: 'aim' as const, aim: o.id, handled: 'covered' as const };
      const own = `note:${o.id}` as const, waits = this.waits(o, after.module);
      const why = reasons.find(r => [...r.reads].some(x => waits.has(x))
        && (!r.there || this.led(o, company, after, act.on ?? [])));
      if (o.until && !after.test(o.until)) {
        const on = this.next(o, after), first = on ? undefined : this.putOff(company, o, before, after);
        return [on ? { ...aim, ended: 'led-on', by: on, witness: own }
          : first ? { ...aim, ended: 'put-off', by: first, witness: own }
          : { ...aim, ended: 'lapsed', by: this.gone(o, before, after), witness: own }];
      }
      const end = o.until ?? (denied && this.done(denied, { before, after }, brought) ? denied : undefined);
      return why ? [{ ...aim, ended: 'met', by: why.by, witness: why.witness }]
        : end ? [{ ...aim, ended: 'met', by: this.come(end, before, after), witness: own }] : [];
    });
  }
  // Whether the one thing an aim denies is so now, by the act's doing. Not where it is something to be found out, or
  // somebody to be met: that meets the aim where the aim led, and not wherever else it is come by (reasons).
  private static done(denied: Predicate, worlds: { before: World; after: World }, brought: ActBrought): boolean {
    const { before, after } = worlds;
    return after.test(denied) && brought.any(denied) && !this.leaves(this.opened(denied, after.module))
      .some(({ leaf }) => leaf.kind === 'call' && this.learned.has(leaf.name) && before.test(leaf) !== after.test(leaf));
  }
  private static readonly learned: ReadonlySet<string> = new Set(['knows', 'acquainted', 'toldBy']);
  // The aim now held for the same end, a further step of one errand (Dova Osei spoken to, and then Okafor told of her):
  // the first is led on to it, and nothing is lost.
  private static next(o: Objective, after: World): string | undefined {
    const end = this.end(o.until!, after.module);
    return after.module.objectives?.find(x => x.id !== o.id && x.until
      && this.end(x.until, after.module) === end && after.test(x.when))?.id;
  }
  // An aim's end as its module writes it out, once for the module.
  private static end(until: Predicate, module: Module): string {
    const ends = ModuleMemo.of(module, 'aims’ ends', () => new Map<Predicate, string>());
    const kept = ends.get(until) ?? JSON.stringify(this.opened(until, module)); ends.set(until, kept);
    return kept;
  }
  // The aim that arose as something was taken up which this one goes on without, and which comes before it: the
  // founder's silver to be sold, before the company goes on through his broken wall. What is carried can be put down,
  // so the aim it put off is not past doing (OR-13478).
  private static putOff(company: string, o: Objective, before: World, after: World): string | undefined {
    const taken = new Set(this.asked(o.when, after).filter(({ leaf, denied }) => denied && leaf.kind === 'call'
      && leaf.name === 'carries' && leaf.args[0] === company && after.test(leaf) && !before.test(leaf))
      .map(l => this.said(l.leaf)));
    return after.module.objectives?.find(x => x.id !== o.id && !before.test(x.when) && after.test(x.when)
      && this.asked(x.when, after).some(l => !l.denied && taken.has(this.said(l.leaf))))?.id;
  }
  // And so of an aim gone, by its id, as the world now stands.
  static onward({ module, world }: { module: Module; world: World }, aim: string): string | undefined {
    const was = module.objectives?.find(o => o.id === aim);
    return was?.until ? this.next(was, world) : undefined;
  }
  // The first fact of a condition that the act brought about, and of what an aim stood on, that it took away.
  private static come(p: Predicate, before: World, after: World): string {
    return this.first(p, before, after, l => after.test(l.leaf) !== l.denied);
  }
  private static gone(o: Objective, before: World, after: World): string {
    return this.first(o.when, before, after, l => after.test(l.leaf) === l.denied);
  }
  private static first(p: Predicate, before: World, after: World, is: (l: Leaf) => boolean): string {
    const leaf = this.leaves(this.opened(p, after.module))
      .find(l => before.test(l.leaf) !== after.test(l.leaf) && is(l));
    return leaf ? this.said(leaf.leaf) : '';
  }
  // What a condition asks, its names said out, but for what is carried, which is one thing to whoever takes it up.
  private static asked(p: Predicate, { module }: World): Leaf[] {
    return this.leaves(Bearing.opened(p, name => name === 'carries' ? undefined : QueryIndex.of(module, name)));
  }
  // A condition with its names said out (Bearing.opened): an aim that named its end and a milestone that wrote the same
  // end out were two things to the text of each fact, and the aim was never said to be met.
  private static opened(p: Predicate, module: Module): Predicate {
    return Bearing.opened(p, name => QueryIndex.of(module, name));
  }
  // Whether the aim led to where the company stands, or to someone or something there, or to what the act was done to.
  private static led(o: Objective, company: string, world: World, on: readonly string[]): boolean {
    const here = world.relates('at') ? world.one('at', company) : undefined;
    return (o.toward ?? []).some(to => on.includes(to) || (!!here && (to === here || world.one('at', to) === here)));
  }
  private static reasons(company: string, before: World, after: World, { delta, combat, goals }: Concluding): Reason[] {
    const gains = combat.flatMap(e => e.type === 'gain' && (e.milestone ?? e.seen) !== undefined ? [e] : []);
    const earned = gains.flatMap(e => {
      const witness: Witness = `fight:gain:${e.target}:experience`;
      const ends = e.milestone !== undefined ? [{ id: e.milestone, when: this.asks(after, e.milestone) }]
        : (goals ?? []).filter(g => !before.test(g.goal) && after.test(g.goal)).map(g => ({ id: g.id, when: g.goal }));
      return ends.map(({ id, when }) => ({ by: id, witness,
        reads: this.turned(this.opened(when, after.module), before, after) }));
    });
    return [...Delta.facts(delta, 'been').filter(([who]) => who === company)
      .map(([, place]) => ({ by: place!, witness: `at:${place!}` as const, reads: new Set([`!been(${company},${place!})`]) })),
    ...Delta.facts(delta, 'knows').filter(([who]) => who === company)
      .map(([, what]) => this.found(`knows(${company},${what!})`, what!)),
    ...Delta.facts(delta, 'acquainted').filter(([, whom]) => whom === company)
      .map(([who]) => this.found(`acquainted(${who!},${company})`, who!)),
    // Told by them what it went to them for (discovery.kyr's heardFrom, OR-12972).
    ...Delta.facts(delta, 'toldBy').filter(([who]) => who === company)
      .map(([, teller]) => this.found(`toldBy(${company},${teller!},?)`, teller!)),
    ...earned];
  }
  // Found out, or met: the journal has it.
  private static found(fact: string, by: string): Reason {
    return { by, witness: `note:${by}`, reads: new Set([`!${fact}`]), there: true };
  }
  // What a milestone's own rule asks, and the milestone itself.
  private static asks(world: World, id: string): Predicate {
    const achieved: Predicate = { kind: 'call', name: 'achieved', args: [id] };
    const rule = LineIndex.of(world.module.rules).get(`${id}_achieved`);
    return rule ? { kind: 'and', left: rule.when, right: achieved } : achieved;
  }
  // What of a condition the act turned, held or denied: an aim may wait on either (until a pin is carried; while the
  // web still hangs).
  private static turned(p: Predicate, before: World, after: World): ReadonlySet<string> {
    return new Set(this.leaves(p).filter(l => before.test(l.leaf) !== after.test(l.leaf))
      .flatMap(l => [this.said(l.leaf), `!${this.said(l.leaf)}`]));
  }
  // One that compares what the rest of its condition has bound, its names still open (within(?p, ?s) of `peril(?s) and
  // at(c, ?p) and within(?p, ?s)`), is no fact by itself, and is asked of nothing: a barrow gone into with an aim held
  // for as long as nothing meant the company harm had stopped the game (OR-13259).
  private static compares(p: Predicate): boolean {
    return p.kind === 'call' && ComputedRelations.has(p.name) && p.args.some(a => a.startsWith('?'));
  }
  // What the end of an aim turns on.
  private static waits(o: Objective, module: Module): ReadonlySet<string> {
    return new Set(this.leaves(this.opened(KyrObjectives.ending(o), module)).map(l => `${l.denied ? '!' : ''}${this.said(l.leaf)}`));
  }
  private static leaves(p: Predicate, denied = false): Leaf[] {
    if (p.kind === 'and' || p.kind === 'or') { return [...this.leaves(p.left, denied), ...this.leaves(p.right, denied)]; }
    return p.kind === 'not' ? this.leaves(p.value, !denied)
      : p.kind === 'boolean' || this.compares(p) ? [] : [{ leaf: p, denied }];
  }
  // A name left open is any ("?f" and "?what" the same).
  private static said(p: Predicate): string {
    return p.kind === 'call' ? `${p.name}(${p.args.map(a => a.startsWith('?') ? '?' : a).join()})` : JSON.stringify(p);
  }
}

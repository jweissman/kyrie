import { Delta, type Objective, type Predicate, type World, type WorldDelta,
  KyrObjectives } from 'kyr-lang';
import type { CombatEvent } from '../model';
import type { ActConsequence } from '../record/act-consequence';
import type { Witness } from '../record/told-witness';

// Something the act brought to its end: the place come to for the first time, the milestone, or the module seen
// through (by), what of the record says so (witness), and what it turns on (reads: conditions, a denial after "!").
// there: it meets only an aim that led to where it was done.
interface Reason { by: string; witness: Witness; reads: ReadonlySet<string>; there?: true }
// on: whom and what the act was done to, as it was bound.
export interface Concluding { delta: WorldDelta; combat: readonly CombatEvent[]; on?: readonly string[] | undefined;
  goals?: readonly { id: string; goal: Predicate }[] }

// The aims an act met, and why (OR-11280, OR-11209). Any aim gone in the same act as any milestone's experience had
// been said met, so that one that lapsed as another story was seen through would be; and one met by arriving, which
// earns nothing, never was. An act meets an aim that it ends by bringing to its end the very thing the aim waits on:
// the first coming to a place it holds until the company has been to, or a milestone or a module's goal, its
// experience the company's, that turns on what the aim turned on; or, where the aim led (toward), what it was to find
// out or whom it was to meet (OR-11508: "Ask at Finnan's house after the work", asked, was on no page after, with no
// word). The same learned anywhere else leaves the aim to lapse: nobody asked on the lane after all.
// Where its author says what it is for (until …), it is met as that comes to be so, and by nothing else.
export class AimsConcluded {
  static of(company: string, before: World, after: World, act: Concluding): ActConsequence[] {
    const reasons = this.reasons(company, before, after, act);
    if (!reasons.length) { return []; }
    return (after.module.objectives ?? []).flatMap(o => {
      const waits = this.waits(o), why = reasons.find(r => [...r.reads].some(x => waits.has(x))
        && (!r.there || this.led(o, company, after, act.on ?? [])));
      return why && before.test(o.when) && (o.until ? after.test(o.until) : !after.test(o.when)) ? [{ kind: 'aim' as const, aim: o.id, by: why.by,
        handled: 'covered' as const, witness: why.witness }] : [];
    });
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
      return ends.map(({ id, when }) => ({ by: id, witness, reads: this.turned(when, before, after) }));
    });
    return [...Delta.facts(delta, 'been').filter(([who]) => who === company)
      .map(([, place]) => ({ by: place!, witness: `at:${place!}` as const, reads: new Set([`!been(${company},${place!})`]) })),
    ...Delta.facts(delta, 'knows').filter(([who]) => who === company)
      .map(([, what]) => this.found(`knows(${company},${what!})`, what!)),
    ...Delta.facts(delta, 'acquainted').filter(([, whom]) => whom === company)
      .map(([who]) => this.found(`acquainted(${who!},${company})`, who!)),
    ...earned];
  }
  // Found out, or met: the journal has it.
  private static found(fact: string, by: string): Reason {
    return { by, witness: `note:${by}`, reads: new Set([`!${fact}`]), there: true };
  }
  // What a milestone's own rule asks, and the milestone itself.
  private static asks(world: World, id: string): Predicate {
    const achieved: Predicate = { kind: 'call', name: 'achieved', args: [id] };
    const rule = world.module.rules?.find(r => r.id === `${id}_achieved`);
    return rule ? { kind: 'and', left: rule.when, right: achieved } : achieved;
  }
  // What of a condition the act turned, held or denied: an aim may wait on either (until a pin is carried; while the
  // web still hangs).
  private static turned(p: Predicate, before: World, after: World): ReadonlySet<string> {
    return new Set(this.leaves(p).filter(l => before.test(l.leaf) !== after.test(l.leaf))
      .flatMap(l => [this.said(l.leaf), `!${this.said(l.leaf)}`]));
  }
  // What the end of an aim turns on.
  private static waits(o: Objective): ReadonlySet<string> {
    return new Set(this.leaves(KyrObjectives.ending(o)).map(l => `${l.denied ? '!' : ''}${this.said(l.leaf)}`));
  }
  private static leaves(p: Predicate, denied = false): { leaf: Predicate; denied: boolean }[] {
    if (p.kind === 'and' || p.kind === 'or') { return [...this.leaves(p.left, denied), ...this.leaves(p.right, denied)]; }
    return p.kind === 'not' ? this.leaves(p.value, !denied) : p.kind === 'boolean' ? [] : [{ leaf: p, denied }];
  }
  private static said(p: Predicate): string {
    return p.kind === 'call' ? `${p.name}(${p.args.join()})` : JSON.stringify(p);
  }
}

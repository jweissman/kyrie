import { Delta, type Objective, type Predicate, type World, type WorldDelta } from 'kyr-lang';
import type { CombatEvent } from '../model';
import type { ActConsequence } from '../record/act-consequence';
import type { Witness } from '../record/told-witness';

// Something the act brought to its end: the place come to for the first time, the milestone, or the module seen
// through (by), what of the record says so (witness), and what it turns on (reads: conditions, a denial after "!").
interface Reason { by: string; witness: Witness; reads: ReadonlySet<string> }
export interface Concluding { delta: WorldDelta; combat: readonly CombatEvent[];
  goals?: readonly { id: string; goal: Predicate }[] }

// The aims an act met, and why (OR-11280, OR-11209). Any aim gone in the same act as any milestone's experience had
// been said met, so that one that lapsed as another story was seen through would be; and one met by arriving, which
// earns nothing, never was. An act meets an aim that it ends by bringing to its end the very thing the aim waits on:
// the first coming to a place it holds until the company has been to, or a milestone or a module's goal, its
// experience the company's, that turns on what the aim turned on.
export class AimsConcluded {
  static of(company: string, before: World, after: World, act: Concluding): ActConsequence[] {
    const reasons = this.reasons(company, before, after, act);
    if (!reasons.length) { return []; }
    return (after.module.objectives ?? []).flatMap(o => {
      const waits = this.waits(o), why = reasons.find(r => [...r.reads].some(x => waits.has(x)));
      return why && before.test(o.when) && !after.test(o.when) ? [{ kind: 'aim' as const, aim: o.id, by: why.by,
        handled: 'covered' as const, witness: why.witness }] : [];
    });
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
    ...earned];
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
  // What an aim's condition is made of.
  private static waits(o: Objective): ReadonlySet<string> {
    return new Set(this.leaves(o.when).map(l => `${l.denied ? '!' : ''}${this.said(l.leaf)}`));
  }
  private static leaves(p: Predicate, denied = false): { leaf: Predicate; denied: boolean }[] {
    if (p.kind === 'and' || p.kind === 'or') { return [...this.leaves(p.left, denied), ...this.leaves(p.right, denied)]; }
    return p.kind === 'not' ? this.leaves(p.value, !denied) : p.kind === 'boolean' ? [] : [{ leaf: p, denied }];
  }
  private static said(p: Predicate): string {
    return p.kind === 'call' ? `${p.name}(${p.args.join()})` : JSON.stringify(p);
  }
}

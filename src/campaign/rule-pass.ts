import type { WorldRule } from 'kyr-lang';
import type { RuleWakes } from './rule-wakes';

export type Wakes = ReturnType<typeof RuleWakes.of>;
export type Asleep = ReturnType<Wakes['asleep']>;
// Which of a pass's rules may be awake, in their order (CampaignTick.pass): read off the rules filed nowhere, the
// woken (RuleWakes' awake) and those held to the clock, not off every rule asleep (OR-4881: 206,712 rules passed over
// asleep in the golden walk's legs, for 5,026 asked). Each is still asked whether it is asleep as the pass comes to it;
// these only spare the pass the rest.
export class RulePass {
  // Whether a rule is of a pass: the upkeep and the late again, else all but the late (CampaignTick.passed).
  static of(rule: WorldRule, again: boolean): boolean { return again ? !!(rule.upkeep || rule.late) : !rule.late; }
  // The places after `after` in a pass's rules, every one of the pass.
  static rest(rules: readonly WorldRule[], again: boolean, after: number): number[] {
    const out: number[] = [];
    for (let i = after + 1; i < rules.length; i++) { if (this.of(rules[i]!, again)) { out.push(i); } }
    return out;
  }
  // The places after `after` in a pass's rules of those that may be awake: filed nowhere, woken, or held to the clock
  // (timed); none, where the wakes cannot say (some filed in another line), for each to be asked as it comes. Given
  // those fired this pass, every place but theirs, before `after` too: a pass comes to its fixed point (OR-7793).
  static ahead(rules: readonly WorldRule[], again: boolean,
    { wakes, asleep, timed, fired }: { wakes: Wakes; asleep: Asleep; timed?: ReadonlySet<WorldRule>;
      fired?: ReadonlySet<number> },
    after: number): number[] | undefined {
    const awake = this.known(rules, wakes) ? wakes.awake(asleep) : undefined;
    if (!awake) { return undefined; }
    const picked = new Set<number>();
    for (const set of [...awake, timed ?? []]) {
      for (const rule of set) {
        const i = this.rank.get(rule);
        if (i !== undefined && this.toCome(i, after, fired) && rules[i] === rule && this.of(rule, again)) {
          picked.add(i);
        }
      }
    }
    return [...picked].sort((a, b) => a - b);
  }
  // A sweep after one that wrote: the rules that settle, awake (or every one, where the wakes cannot say) and unfired.
  static settling(rules: readonly WorldRule[], again: boolean,
    at: { wakes: Wakes; asleep: Asleep; timed?: ReadonlySet<WorldRule>; fired: ReadonlySet<number> }): number[] {
    return (this.ahead(rules, again, at, -1) ?? this.rest(rules, again, -1)).filter(n => !at.fired.has(n)
      && rules[n]!.settles);
  }
  // Whether a sweep asks a place: of the pass, not fired in it, and, in a sweep after the first, a rule that settles.
  static asks(rules: readonly WorldRule[], again: boolean, j: number,
    { fired, later }: { fired: ReadonlySet<number>; later: boolean }): boolean {
    return this.of(rules[j]!, again) && !fired.has(j) && (!later || !!rules[j]!.settles);
  }
  // Whether a place is still to be asked: after the one asked, or, given those fired this pass, any but theirs.
  private static toCome(i: number, after: number, fired?: ReadonlySet<number>): boolean {
    return fired ? !fired.has(i) : i > after;
  }
  // Those found awake before a write (next, the places still to come), with those the write woke (fresh) after
  // `after`: what the pass would read again whole, read off what changed (the woken are all that a write adds; what is
  // filed nowhere and what is timed change only for the rule asked).
  static woke(rules: readonly WorldRule[], again: boolean, next: readonly number[],
    { fresh, after, fired }: { fresh: readonly WorldRule[]; after: number; fired?: ReadonlySet<number> }): number[] {
    if (!fresh.length) { return [...next]; }
    const picked = new Set(next);
    for (const rule of fresh) {
      const i = this.rank.get(rule);
      if (i !== undefined && this.toCome(i, after, fired) && rules[i] === rule && this.of(rule, again)) {
        picked.add(i);
      }
    }
    return [...picked].sort((a, b) => a - b);
  }
  // Each rule's place in the list of rules last passed (read only where rules[place] is the rule), and the lists made
  // known to the wakes they are passed with (filed nowhere, a rule is awake), all weakly: one place a rule, nothing
  // kept by list (a list's places kept with it had held some 10 KB a turn more).
  private static readonly rank = new WeakMap<WorldRule, number>();
  // once: whether no rule is in the list twice (one that is is passed whole, as it comes).
  private static ranked?: { rules: WeakRef<readonly WorldRule[]>; n: number; once: boolean };
  private static readonly knew = new WeakMap<Wakes, WeakSet<readonly WorldRule[]>>();
  private static known(rules: readonly WorldRule[], wakes: Wakes): boolean {
    if (this.ranked?.rules.deref() !== rules || this.ranked.n !== rules.length) {
      for (const [i, r] of rules.entries()) { this.rank.set(r, i); }
      this.ranked = { rules: new WeakRef(rules), n: rules.length, once: new Set(rules).size === rules.length };
    }
    let knew = this.knew.get(wakes);
    if (!knew) { knew = new WeakSet(); this.knew.set(wakes, knew); }
    if (!knew.has(rules)) { wakes.know(rules); knew.add(rules); }
    return this.ranked.once;
  }
}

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
  // (timed); none, where the wakes cannot say (some filed in another line), for each to be asked as it comes.
  static ahead(rules: readonly WorldRule[], again: boolean,
    { wakes, asleep, timed }: { wakes: Wakes; asleep: Asleep; timed?: ReadonlySet<WorldRule> },
    after: number): number[] | undefined {
    const awake = this.known(rules, wakes) ? wakes.awake(asleep) : undefined;
    if (!awake) { return undefined; }
    const picked = new Set<number>();
    for (const set of [...awake, timed ?? []]) {
      for (const rule of set) {
        const i = this.rank.get(rule);
        if (i !== undefined && i > after && rules[i] === rule && this.of(rule, again)) { picked.add(i); }
      }
    }
    return [...picked].sort((a, b) => a - b);
  }
  // Those found awake before a write (next, the places still to come), with those the write woke (fresh) after
  // `after`: what the pass would read again whole, read off what changed (the woken are all that a write adds; what is
  // filed nowhere and what is timed change only for the rule asked).
  static woke(rules: readonly WorldRule[], again: boolean, next: readonly number[],
    { fresh, after }: { fresh: readonly WorldRule[]; after: number }): number[] {
    if (!fresh.length) { return [...next]; }
    const picked = new Set(next);
    for (const rule of fresh) {
      const i = this.rank.get(rule);
      if (i !== undefined && i > after && rules[i] === rule && this.of(rule, again)) { picked.add(i); }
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

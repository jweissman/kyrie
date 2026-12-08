import type { Campaign } from './campaign';
import type { Objective, Predicate } from 'kyr-lang';

// How far an aim has come, where its condition counts toward a number (OR-8040: "Earn your living" holds while
// wages(party) < 20, and at five the player could not tell whether it was done): the count it waits on, said "5 of
// 20", read from the world as it stands. Only where the condition is held by one such count (among others joined by
// and), never under a not or an or; nothing where the aim counts nothing. Said quietly by the aim's row (AimSaid),
// never as a counter on the telling (the Atlas ruling: text is just text).
export class AimProgress {
  static of(campaign: Campaign, o: Objective): string | undefined {
    const counts = this.counts(o.when);
    if (counts.length !== 1) { return undefined; }
    const [c] = counts, now = campaign.world.number(c!.measure);
    return `${Math.max(0, Math.min(now, c!.of))} of ${c!.of}`;
  }
  // The counts a condition holds while: measure < n (of n), measure <= n (of n + 1), under its ands alone.
  private static counts(p: Predicate): { measure: Extract<Predicate, { kind: 'call' }>; of: number }[] {
    if (p.kind === 'and') { return [...this.counts(p.left), ...this.counts(p.right)]; }
    if (p.kind !== 'compare' || !['<', '<='].includes(p.operator)) { return []; }
    const { left, right } = p;
    if (left.kind !== 'call' || right.kind !== 'number') { return []; }
    return [{ measure: left, of: p.operator === '<' ? right.value : right.value + 1 }];
  }
}

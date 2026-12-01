import type { Choice } from './choice-list';

// What a choice the page leads with costs, said after it in the lead's note (see Affordances' served): a bed, a light,
// a hand, a cure, a sale, a lesson. Kept apart from Affordances, which is at its length.
// Its price is the row's own (Choice.priced, the engine's number: ChoiceGrouping.price), never read back out of its
// note's words (AR-05); a row that cannot be had now says none, as its note does not.
export class ChoicePrice {
  private static coin(c: Choice): string | undefined {
    return c.priced && !c.disabled ? `${c.priced.coin} coin` : undefined;
  }
  // Words that say a price last ("A torch — 1 coin"), without it: it is said beside them, as a time is.
  static unsaid(label: string, priced?: string): string {
    return priced && label.endsWith(` — ${priced}`) ? label.slice(0, -` — ${priced}`.length) : label;
  }
  static fee(c: Choice): string {
    const fee = this.coin(c);
    return fee ? `, ${fee}` : '';
  }
  // What a lesson teaches, out of its row's words ("Train Wenna in Cleave — 20 coin": Cleave).
  static lesson(c: Choice): string { return c.label.replace(/^Train (\S+ )?(in )?| — .+$/g, ''); }
  // Its price said after it, unless its own words say it already ("Ask Ebba for healing, 2 coin": CL-24).
  static priced(c: Choice): string {
    const fee = this.coin(c), said = !!fee && c.label.endsWith(fee);
    return `${c.label.charAt(0).toLowerCase()}${c.label.slice(1)}${fee && !said ? `, ${fee}` : ''}`;
  }
}

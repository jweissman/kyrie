import type { Choice } from './choice-list';

// What a choice the page leads with costs, said after it in the lead's note (see Affordances' served): a bed, a light,
// a hand, a cure, a sale, a lesson. Kept apart from Affordances, which is at its length.
// Its price is the row's own (Choice.priced, the engine's number: ChoiceGrouping.price), never read back out of its
// note's words (AR-05); a row that cannot be had now says none, as its note does not.
export class ChoicePrice {
  private static coin(c: Choice): string | undefined {
    return c.priced && !c.disabled ? `${c.priced.coin} coin` : undefined;
  }
  // Whether words say what an act takes already: "Buy the hare for a coin" had said its one coin twice.
  static says(words: string, coin: number): boolean {
    return words.includes(`${coin} coin`) || (coin === 1 && words.includes('a coin'));
  }
  // Words that say a price last ("A torch — 1 coin"), without it: it is said beside them, as a time is.
  static unsaid(label: string, priced?: string): string {
    return priced && label.endsWith(` — ${priced}`) ? label.slice(0, -` — ${priced}`.length) : label;
  }
  // What is said of a ware beside its price: how it compares with what its buyer has on, else what it is for (OR-11915:
  // a counter's lamp said nothing of the oil it burns, which the engine had told of it and no page drew), and what
  // follows from buying it: that the company has none (Choice.follows).
  static beside(c: Choice): string | undefined {
    return [c.priced?.versus ?? c.priced?.use, c.follows].filter(Boolean).join(' · ') || undefined;
  }
  // What a trader buys, at the head of the trade: "Buys chapel plate for 12 coin, grave rings for 8." had been
  // "chapel plate (12), grave rings (8)", which said neither how many nor how much.
  static buys(all: readonly { name: string; price: number }[]): string {
    return `Buys ${all.slice(0, 4).map((b, i) => `${b.name.toLowerCase()} for ${b.price}${i ? '' : ' coin'}`).join(', ')}${
      all.length > 4 ? ', and more' : ''}.`;
  }
  static fee(c: Choice): string {
    const fee = this.coin(c);
    return fee ? `, ${fee}` : '';
  }
  // Its price said after it, unless its own words say it already ("Ask Ebba for healing, 2 coin": CL-24).
  static priced(c: Choice): string {
    const fee = this.coin(c), said = !!fee && c.label.endsWith(fee);
    return `${c.label.charAt(0).toLowerCase()}${c.label.slice(1)}${fee && !said ? `, ${fee}` : ''}`;
  }
}

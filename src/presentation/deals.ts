import type { Choice } from './choice-list';

// Layer: the generic player (presentation). A sale worth leading to, by one reading of it (the owner, 24 December: a
// deal's mark "seemingly lost"; OR-11189): something the company carries that someone here has named a price for
// (sell), or a treasure a dealer takes at half its worth (sell_valuable), or all such things that were found, at once
// (sell_finds, OR-13283); never what one of the company is wearing or has in hand, nor the odds and ends anyone in
// trade would give a coin for (sell_ware). The glance leads by it, a journey stops by it, the talk's Trade is marked
// and opened by it. Until 24 December each of the four had a list of its own, and none held the first: a dealer asking
// for grave rings, met with one in the pack, bore no mark.
export class Deals {
  static readonly all = 'sell_finds';
  static readonly schemas: readonly string[] = ['sell', 'sell_valuable', Deals.all];
  // worn: whether a thing is on one of them (Knowing.worn).
  static is(worn: (item: string) => boolean, schema: string | undefined, item: string | undefined): boolean {
    return schema === this.all || !!item && this.schemas.includes(schema ?? '') && !worn(item);
  }
  // The sales worth leading to among the rows, by their acts' schemas and what each is bound to.
  static among(worn: (item: string) => boolean, schema: ReadonlyMap<string, string>,
    args: ReadonlyMap<string, string[]>): Set<string> {
    return new Set([...schema].filter(([id, name]) => this.is(worn, name, args.get(id)?.[0])).map(([id]) => id));
  }
  // The one that fetches most, of the rows here.
  static best(leaves: readonly Choice[], deals: ReadonlySet<string> | undefined): Choice | undefined {
    return leaves.filter(c => deals?.has(c.command ?? '')).sort((a, b) => (b.priced?.coin ?? 0) - (a.priced?.coin ?? 0))[0];
  }
}

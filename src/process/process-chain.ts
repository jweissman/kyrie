// A way something wanted and not so may come to be so (ProcessLinks): an act (its schema's id), with the one place it
// is done at, whom it wants there and what it is to be done with or to (of, by the act's own names); a place to be gone
// to, or to see something at (at alone); or a thing of a kind (thing), wherever one is to be had. asks: what it asks
// that is not so either, all of it, each by any one of its wants, by their keys. None: it can be done now, but for
// where the company is and the hour.
export interface ChainLink {
  readonly act?: string; readonly of?: Readonly<Record<string, string>>; readonly at?: string;
  readonly whom?: readonly string[]; readonly thing?: string;
  // It is done with somebody whom nothing it says names: whoever buys.
  readonly anyone?: true;
  readonly asks: readonly (readonly string[])[];
}
// Whether the company knows where a link is to be done, or its thing had, and can go there: the player's to say.
export type ChainOpen = (link: ChainLink) => boolean;
// What there is to do next, any of it now: each act, and each thing to be had, that the end wants and nothing is wanted
// for. Or, where some part of it is not to be had by anything known, what is lacking: each by the kinds of thing any
// one of which would do.
export interface ChainNext { readonly steps: readonly ChainLink[]; readonly lacks: readonly (readonly string[])[] }

// What an end wants first, read back act by act as far as it goes (OR-11332): the supper wants the pot ready, the pot
// grain and fish in it, and those the barley and the trout in hand. Read one act back, the supper had led nothing,
// "what it waits on is still to be found" with both in the company's hands. Each want by the ways it may come to be
// so, as one world stands; which of them the company can take turns on what it knows, and is asked of it (next).
export class ProcessChain {
  // ends: the ways to the end itself.
  constructor(readonly ends: readonly ChainLink[], readonly wants: ReadonlyMap<string, readonly ChainLink[]>) {}
  // None where it leads nowhere and nothing that can be named is lacking.
  next(open: ChainOpen): ChainNext | undefined {
    const far = this.reached(open), steps = new Set<ChainLink>();
    const end = this.nearest(this.ends, far, open);
    if (end) { this.walk(end, { far, open, steps, been: new Set() }); return { steps: [...steps], lacks: [] }; }
    const lacks = this.least(this.ends.map(l => this.lacking(l, far, new Set())));
    return lacks?.length ? { steps: [], lacks } : undefined;
  }
  // How many steps off each want is, of those that can be come to: from what wants nothing first, on to what wants
  // that. Two acts that each want the other's end first are never come to.
  private reached(open: ChainOpen): ReadonlyMap<string, number> {
    const far = new Map<string, number>();
    for (let more = true; more;) {
      more = false;
      for (const [key, links] of this.wants) {
        const link = far.has(key) ? undefined : this.nearest(links, far, open);
        if (link) { far.set(key, 1 + this.off(link, far)!); more = true; }
      }
    }
    return far;
  }
  private nearest(links: readonly ChainLink[], far: ReadonlyMap<string, number>, open: ChainOpen):
    ChainLink | undefined {
    return links.map(link => ({ link, off: this.off(link, far) }))
      .filter(x => x.off !== undefined && (!!x.link.asks.length || open(x.link)))
      .toSorted((a, b) => a.off! - b.off!)[0]?.link;
  }
  // Every one of what it asks, each by the nearest that would do; none where one of them cannot be come to.
  private off(link: ChainLink, far: ReadonlyMap<string, number>): number | undefined {
    let off = 0;
    for (const any of link.asks) {
      const near = any.reduce((least, key) => Math.min(least, far.get(key) ?? Infinity), Infinity);
      if (near === Infinity) { return undefined; }
      off += near;
    }
    return off;
  }
  private walk(link: ChainLink, at: { far: ReadonlyMap<string, number>; open: ChainOpen; steps: Set<ChainLink>;
    been: Set<string> }): void {
    if (!link.asks.length) { at.steps.add(link); return; }
    for (const any of link.asks) {
      const key = any.toSorted((a, b) => (at.far.get(a) ?? Infinity) - (at.far.get(b) ?? Infinity))[0]!;
      // Any one of several ways to it that can be done now is a step, whichever the player takes.
      if (at.been.has(key)) { continue; }
      at.been.add(key);
      const links = this.wants.get(key)!, now = links.filter(l => !l.asks.length && at.open(l));
      if (now.length) { now.forEach(l => at.steps.add(l)); continue; }
      this.walk(this.nearest(links, at.far, at.open)!, at);
    }
  }
  // What a link lacks, that nothing known brings; none where that cannot be named.
  private lacking(link: ChainLink, far: ReadonlyMap<string, number>, been: ReadonlySet<string>):
    string[][] | undefined {
    const each = link.asks.filter(any => !any.some(key => far.has(key)))
      .map(any => this.either(any.map(key => this.wanting(key, far, been))));
    return each.some(x => !x) ? undefined : each.flatMap(x => x!);
  }
  private wanting(key: string, far: ReadonlyMap<string, number>, been: ReadonlySet<string>): string[][] | undefined {
    if (been.has(key)) { return undefined; }
    const on = new Set([...been, key]), links = this.wants.get(key) ?? [], thing = links.find(l => l.thing)?.thing;
    // A thing is named itself, never what might be given for it.
    return thing ? [[thing]] : this.either(links.map(l => l.asks.length ? this.lacking(l, far, on) : undefined));
  }
  // Of several ways that each lack one thing, any of those things would do; else the way that lacks least.
  private either(ways: readonly (string[][] | undefined)[]): string[][] | undefined {
    const named = ways.filter(w => !!w?.length) as string[][][];
    return named.length > 1 && named.every(w => w.length === 1) ? [[...new Set(named.flat(2))]] : this.least(named);
  }
  private least(ways: readonly (string[][] | undefined)[]): string[][] | undefined {
    return ways.filter(w => !!w?.length).toSorted((a, b) => a!.length - b!.length)[0];
  }
}

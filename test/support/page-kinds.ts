import { expect } from 'bun:test';
import kept from '../../ratchets.json';
import { PageCensus, type Kind, type Page } from './page-census';

// The pages of some census walks (PageWalks) held to their ratchets by kind: test/one-menu-census each night,
// test/more-countries each week. The kinds those walks are to reach are named.
export class PageKinds {
  private static most(key: string): number {
    return (kept as Record<string, { value: number } | undefined>)[`page-census.${key}`]?.value ?? 0;
  }
  // letBy: the most pages of these walks let by for having nothing of another intention to offer.
  static held(pages: Page[], reached: readonly Kind[], letBy = kept['menu-exceptions.repeats'].value): void {
    const t = PageCensus.tally(pages), over: string[] = [];
    for (const kind of PageCensus.kinds) {
      const k = t[kind];
      console.log(`${kind}: ${k.pages} pages; past four ${k.over}, phantoms ${k.phantoms}, repeated intentions `
        + `${k.repeats}, lists ${k.lists}; most ${k.most}${k.examples.length ? `; e.g. ${k.examples[0]}` : ''}`);
      for (const [measure, n] of Object.entries({ over: k.over, phantoms: k.phantoms, repeats: k.repeats,
        lists: k.lists })) {
        const most = this.most(`${kind}.${measure}`);
        if (n > most) { over.push(`${kind}.${measure} ${n} (kept ${most})`); }
      }
    }
    // The pages where a second row of one intention stood because nothing of another had a reason to be offered (rule
    // 5's own exception, PageCensus.another): printed, and held by a ratchet of their own, so that it cannot grow
    // unseen. The orrery's gear, the aim's step, and a topaz beside it, at the adit's mouth.
    const allowed = PageCensus.kinds.flatMap(k => t[k].allowed);
    console.log(`let by, nothing of another intention there to offer: ${allowed.length} pages`, allowed);
    expect(allowed.length).toBeLessThanOrEqual(letBy);
    // Every kind the walks are to reach, reached.
    expect(reached.filter(k => !t[k].pages)).toEqual([]);
    expect(over).toEqual([]);
  }
}

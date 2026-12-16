import { describe, expect, it } from 'bun:test';
import kept from '../ratchets.json';
import { PageCensus, type Kind, type Page } from './support/page-census';
import { PageWalks } from './support/page-walks';

// OR-8098's census (doc/design/menu-items.md, "How it is held"): every page of the census walks, of every kind (the
// opening, the place at rest and each lens over it, a talk, a trade, a fight), drawn as the page draws it and every
// menu action item on it counted (PageCensus): the items past four (rule 2), the phantoms, items that are none of the
// question's rows (rule 1), the repeated intentions among the four at rest (rule 5), and the pages that carry a list
// hint (rule 10, sparing). Each sum by kind is a ratchet that only falls (ratchets.json, page-census.<kind>.<measure>),
// zero its target but for the lists; the breakdown is printed for the commit to quote, and shows each fix lowering
// its line. The walks are four lives of the census's worlds and Porthalen's counter (PageWalks).
const ceiling = (key: string): number | undefined =>
  (kept as Record<string, { value: number } | undefined>)[`page-census.${key}`]?.value;
const pages: Page[] = [];
describe('every page of the census walks, by its kind', () => {
  for (const life of PageWalks.lives) {
    it(`${life.name}: walked through the page's own host`, async () => {
      const w = await PageWalks.life(life);
      pages.push(...w.pages);
      expect(w.frames).toBeGreaterThan(PageWalks.steps);
    }, 300000);
  }
  it('Porthalen\'s counter: traded through', async () => {
    const w = await PageWalks.trade();
    pages.push(...w.pages);
    expect(w.pages.some(p => p.kind === 'trade')).toBe(true);
  }, 120000);
  it('holds each kind\'s items past four, phantoms, repeated intentions and lists to their ratchets', () => {
    const t = PageCensus.tally(pages), over: string[] = [];
    for (const kind of PageCensus.kinds) {
      const k = t[kind];
      console.log(`${kind}: ${k.pages} pages; past four ${k.over}, phantoms ${k.phantoms}, repeated intentions `
        + `${k.repeats}, lists ${k.lists}; most ${k.most}${k.examples.length ? `; e.g. ${k.examples[0]}` : ''}`);
      for (const [measure, n] of Object.entries({ over: k.over, phantoms: k.phantoms, repeats: k.repeats,
        lists: k.lists })) {
        const most = ceiling(`${kind}.${measure}`);
        if (most === undefined || n > most) { over.push(`${kind}.${measure} ${n} (kept ${most ?? 'none'})`); }
      }
    }
    // Every kind the walks are to reach, reached.
    expect((['rest', 'lens', 'talk', 'trade', 'fight'] as Kind[]).filter(k => !t[k].pages)).toEqual([]);
    expect(over).toEqual([]);
  });
});

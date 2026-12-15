import { describe, expect, it } from 'bun:test';
import { NamesCensus } from '../../scripts/names-census';

// OR-8722 (the owner, 18 December: "for the first hex everything has a normal interpretable common name (the official
// 'loopback' or mirror-common from the `languages` repo)"; "'Whitehythe' is not something `languages` would return").
// Every name given in the first country of s0, s4 and s7 (its own name, its settlements, its sites, its rivers,
// lakes, woods, fells, peaks and passes, and every proper name its text gives a place) is one the languages library's
// Common could have said: made whole of the library's concepts. Before, 51 of 106 were not (Oakhythe, Alderminster,
// Trēowstede, Galadhael, Bearhurst, Duskcarr, Mosstarn, Flowerweald...). Its provinces' and neighbours' names are
// theirs, beyond it. The countries drawn only, no world built (scripts/names-census.ts).
describe('the first country\'s names', () => {
  it('are all the languages library\'s Common, on s0, s4 and s7', async () => {
    const all = (await NamesCensus.run()).filter(n => !n.beyond);
    expect(all.length).toBeGreaterThan(100);
    expect(all.filter(n => !n.common).map(n => `${n.seed} ${n.namer} ${n.what}: ${n.name}`)).toEqual([]);
  }, 30000);
  it('reads a name made of the library\'s concepts as Common, and one of an old morpheme as not', () => {
    expect(['Glenwatch', 'Brookstead', 'Deepriver', 'the Fern Mound'].map(n => NamesCensus.common(n)))
      .toEqual([true, true, true, true]);
    expect(['Whitehythe', 'Alderminster', 'Bearhurst', 'Trēowstede'].map(n => NamesCensus.common(n)))
      .toEqual([false, false, false, false]);
  });
});

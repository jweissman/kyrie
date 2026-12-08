import { describe, expect, it } from 'bun:test';
import { StockOpenings } from '../../src/world/stock-openings';
import { Origins } from '../../src/world/origins';
import { Scenarios } from '../../web/scenarios';
import { Prologue } from '../../src/presentation/prologue';

// The wait while the world is drawn is the life's own first page (OR-8078): a life set out into a stock opening had
// waited on the plain setting-out page, since its origin's told pages were withheld (OR-8021). The opening's own first
// lines, as its source says them (the voices through the grate under the mill), are what the country tells the page
// in their place, under the opening's title, over the dark: engine-owned, read from the opening's data, no page list.
describe('a stock opening\'s own first lines, told while the world is drawn', () => {
  it('are the oubliette\'s voices through the grate, over the dark, in every reason for coming\'s place', async () => {
    const o = await StockOpenings.load(Scenarios.source(), 'oubliette'), told = StockOpenings.told(o)!;
    expect([told.title, told.dark, told.beats.length]).toEqual(['The mill at the ford', true, 3]);
    // Said in the script as Morrow's line through the grate (OR-8097: speech as lines, its manner with it).
    expect(told.beats[0]).toStartWith('\'Forty years of ford-pennies, Hale!\' says Morrow, through the grate.');
    expect(told.beats.every(b => !/[{}]/.test(b))).toBe(true);
    const origins = Origins.told([{ id: 'lost', title: 'Lost', choice: 'x', opening: { title: 'Gone under', beats: ['A forest.'] } }],
      'oubliette', told);
    expect(origins.map(c => c.opening?.title)).toEqual(['The mill at the ford']);
    // A life in no stock opening keeps its origin's.
    expect(Origins.told(origins, undefined, told)).toBe(origins);
  });
  it('tells nothing where an opening names a line its source does not hold', async () => {
    const o = await StockOpenings.load(Scenarios.source(), 'oubliette');
    expect(StockOpenings.told({ ...o, manifest: { ...o.manifest, told: ['dark_nowhere'] } })).toBeUndefined();
    expect(StockOpenings.told({ ...o, manifest: { ...o.manifest, told: undefined } })).toBeUndefined();
    // Named by its page in words (OR-8097: no id on a page): a page with fewer voices than are asked tells nothing.
    expect(o.manifest.told).toBe('the pit, dark: its first three voices');
    expect(StockOpenings.told({ ...o, manifest: { ...o.manifest, told: 'the pit, lit: its first three voices' } }))
      .toBeUndefined();
  });
  // The first place goes on after them (Prologue.dark): the lines here that say what the wait told are left out of
  // it, by their ids; where the wait told nothing (the adit, an origin's opening), nothing is.
  it('leaves what the wait told out of the first place, and nothing where it told nothing', async () => {
    const o = await StockOpenings.load(Scenarios.source(), 'oubliette'), told = StockOpenings.told(o)!;
    const observed = [{ id: 'oubliette__dark_morrow', text: told.beats[0]! }, { id: 'oubliette__dark_aled', text: told.beats[1]! },
      { id: 'oubliette__dark_why', text: 'Aled, hoarse: \'Leave that one out of it, Morrow!\'' }];
    expect([...Prologue.dark({ observed } as never, told.beats)?.apart ?? []]).toEqual(['oubliette__dark_morrow', 'oubliette__dark_aled']);
    expect(Prologue.dark({ observed } as never, [])).toBeUndefined();
  });
});

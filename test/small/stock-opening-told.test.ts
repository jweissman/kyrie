import { describe, expect, it } from 'bun:test';
import { StockOpenings } from '../../src/world/stock-openings';
import { Origins } from '../../src/world/origins';
import { Scenarios } from '../../web/scenarios';
import { Prologue } from '../../src/presentation/prologue';

// The wait while the world is drawn is the life's own first page (OR-8078): a life set out into a stock opening had
// waited on the plain setting-out page, since its origin's told pages were withheld (OR-8021). The opening's own first
// lines, as its source says them (Wenna's whisper in the dark under the mill, OR-8322), are what the country tells the
// page in their place, under the opening's title, over the dark: engine-owned, read from the opening's data, no page
// list.
describe('a stock opening\'s own first lines, told while the world is drawn', () => {
  it('are the oubliette\'s voice in the dark, over the dark, in every reason for coming\'s place', async () => {
    const o = await StockOpenings.load(Scenarios.source(), 'oubliette'), told = StockOpenings.told(o)!;
    expect([told.title, told.dark, told.beats.length]).toEqual(['The mill at the ford', true, 1]);
    // Said in the script as Wenna's whisper, heard in the dark (OR-8097: speech as lines, its manner with it); her
    // origin's line and the stake follow on the first page, each life's own.
    expect(told.beats[0]).toStartWith('\'Wake up,\' says Wenna, a fierce whisper, off to your left, low to the stone.');
    expect(told.beats.every(b => !/[{}]/.test(b))).toBe(true);
    const origins = Origins.told([{ id: 'lost', title: 'Lost', choice: 'x', opening: { title: 'Gone under', beats: ['A forest.'] } }],
      'oubliette', told);
    expect(origins.map(c => c.opening?.title)).toEqual(['The mill at the ford']);
    // Its own premise told first, over the same dark (OR-9891: a debt begun in the oubliette had first been named
    // when it was called in).
    expect(origins[0]!.opening?.beats).toEqual(['A forest.', told.beats[0]!]);
    // A life in no stock opening keeps its origin's.
    expect(Origins.told(origins, undefined, told)).toBe(origins);
  });
  it('tells nothing where an opening names a line its source does not hold', async () => {
    const o = await StockOpenings.load(Scenarios.source(), 'oubliette');
    expect(StockOpenings.told({ ...o, manifest: { ...o.manifest, told: ['dark_nowhere'] } })).toBeUndefined();
    expect(StockOpenings.told({ ...o, manifest: { ...o.manifest, told: undefined } })).toBeUndefined();
    // Named by its page in words (OR-8097: no id on a page): a page with fewer voices than are asked tells nothing.
    expect(o.manifest.told).toBe('the pit, dark: its first one voice');
    expect(StockOpenings.told({ ...o, manifest: { ...o.manifest, told: 'the pit, lit: its first three voices' } }))
      .toBeUndefined();
  });
  // Told to every life, they are the lines every life hears: a line guarded besides the page's own condition (an
  // origin's reason) is some lives' only, and not counted among them (the oubliette's rebuild: the loft's reason had
  // been told over the dark to every life).
  it('counts only the lines every life hears among a page\'s first voices', async () => {
    const o = await StockOpenings.load(Scenarios.source(), 'oubliette');
    const source = ['Observe cell_1 at cell as sound when (unlit(cell)) "\'Awake?\' says Moll."',
      'Observe cell_2 at cell as sound when (unlit(cell)) and (knows(party, why_loft)) "\'The loft, was it?\'"',
      'Observe cell_3 at cell as felt when (unlit(cell)) "Cold stone."',
      'Observe cell_4 at cell as sound when (unlit(cell)) "\'Noon, then.\' says Moll."'].join('\n');
    const told = (n: string) => StockOpenings.told({ ...o, source,
      manifest: { ...o.manifest, told: `the cell: its first ${n}` } });
    expect(told('two voices')?.beats).toEqual(['\'Awake?\' says Moll.', '\'Noon, then.\' says Moll.']);
    expect(told('three voices')).toBeUndefined();
  });
  // The first place goes on after them (Prologue.dark): the lines here that say what the wait told are left out of
  // it, by their ids; where the wait told nothing (the adit, an origin's opening), nothing is.
  it('leaves what the wait told out of the first place, and nothing where it told nothing', async () => {
    const o = await StockOpenings.load(Scenarios.source(), 'oubliette'), told = StockOpenings.told(o)!;
    const observed = [{ id: 'oubliette__dark_wenna', text: told.beats[0]! },
      { id: 'oubliette__dark_why', text: '\'You paid a penny to sleep in our loft,\' says Wenna, in the dark.' }];
    expect([...Prologue.dark({ observed } as never, told.beats)?.apart ?? []]).toEqual(['oubliette__dark_wenna']);
    expect(Prologue.dark({ observed } as never, [])).toBeUndefined();
  });
});

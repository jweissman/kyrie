import { describe, expect, it, spyOn } from 'bun:test';
import { Items } from '../src/campaign/items';
import { ScreenModel } from '../src/ui/screen-model';
import { Tiny } from './support/tiny';
import { Played } from './support/played';

// What a search turns up comes when it has run its course, not before it is known whether it happened. Found by an
// architecture review: the search's finds were handed over as it began, and kept though the light gave out in the
// middle of it and it failed. In a dark cellar of its own (OR-9510: it had drawn a1 and stood in its barrow passage),
// the torch lit, and burned down until it will give out before the search is done.
const cellar = `
  Place cellar "the cellar" is room at 0, 0 underground.
  Company party "You" of 1 at cellar.
  Initially Assert unlit(cellar).`;
class Search {
  static async begin(failing: boolean): Promise<Tiny> {
    const t = await Tiny.start(cellar, { horizon: ['services'] });
    await t.play('Pack › A torch › Light');
    for (let i = 0; failing && i < 12 && !Search.of(t)?.gutters; i++) { await t.play('Wait a while'); }
    expect(!!Search.of(t)?.gutters).toBe(failing);
    return t;
  }
  static of(t: Tiny) { return ScreenModel.build(t.campaign).camp.find(a => a.does === 'search'); }
  static async search(t: Tiny) {
    const rummage = spyOn(Items, 'rummage');
    try {
      const event = await Played.leg(t.session, Search.of(t)!.command!);
      return { event, rummaged: rummage.mock.calls.length };
    } finally { rummage.mockRestore(); }
  }
}

describe('a search', () => {
  it('turns up nothing when the light gives out in the middle of it', async () => {
    const { event, rummaged } = await Search.search(await Search.begin(true));
    expect(event.result).toBe('failure');
    expect(rummaged).toBe(0);
  });
  it('turns up what it finds when it runs its course', async () => {
    const { event, rummaged } = await Search.search(await Search.begin(false));
    expect(event.result).toBe('success');
    expect(rummaged).toBe(1);
  });
});

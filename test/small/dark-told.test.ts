import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Told } from '../../web/reader/stage/told';

// The dark told truly (the second blind playtest, 15 November: "You have no light to see by. A torch or a candle is a
// coin at a chandler's" was said, in both runs, to a company carrying a torch, a candle and the Light spell). The dark
// itself is the engine's to say, never the page's (OR-2310: its "It is dark here." over the undercroft's one sentence
// heard): a company that can make a light is told nothing more by the page, its lighting acts below; one the engine
// says has no light, and none it can make, where a light is had.
describe('the dark', () => {
  it('sends to the chandler only a company with nothing to light', async () => {
    const t = await Tiny.start(`Place cellar "the cellar" is room at 0, 0 indoors.
      Initially Assert unlit(cellar).
      Company party "You" of 1 at cellar.`);
    expect(t.screen.dark).toBe(true);
    expect(t.glance.need).toContain('Dark, a light to hand');
    expect(Told.dark(t.screen, t.glance.need)).toBeUndefined();
    const bare = { ...t.screen, items: t.screen.items.filter(i => !i.light) };
    expect(Told.dark(bare, ['No light'])).toBe(Told.unlit);
    expect(Told.dark(bare, undefined)).toBeUndefined();
  });
});

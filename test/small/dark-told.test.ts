import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { SceneTold } from '../../src/frame/scene-told';
import { MenuTree } from '../../src/frame/menu-tree';

// The dark told truly (the second blind playtest, 15 November: "You have no light to see by. A torch or a candle is a
// coin at a chandler's" was said, in both runs, to a company carrying a torch, a candle and the Light spell). The dark
// itself is the engine's to say, never the page's (OR-2310: its "It is dark here." over the undercroft's one sentence
// heard; SceneTold, OR-2413: the engine's note, every client drawing it): a company that can make a light is told
// nothing more, its lighting acts below; one the engine says has no light, and none it can make, where a light is had.
describe('the dark', () => {
  it('sends to the chandler only a company with nothing to light', async () => {
    const t = await Tiny.start(`Place cellar "the cellar" is room at 0, 0 indoors.
      Initially Assert unlit(cellar).
      Company party "You" of 1 at cellar.`, { horizon: ['belongings'] });
    expect(t.screen.dark).toBe(true);
    expect(t.glance.need).toContain('Dark, a light to hand');
    expect(SceneTold.dark(t.screen, t.glance.need)).toBeUndefined();
    // Nor does the question's telling say it (Question.told), which every client draws.
    expect(MenuTree.question(t, { kind: 'place' }).told?.some(p => p.kind === 'dark')).toBe(false);
    const way = { blocked: undefined } as unknown as (typeof t.screen.exits)[number];
    const bare = { ...t.screen, items: t.screen.items.filter(i => !i.light), exits: [way] };
    expect(SceneTold.dark(bare, ['No light'])).toBe(SceneTold.unlit);
    expect(SceneTold.dark(bare, undefined)).toBeUndefined();
    // Nor a prison, no way out of it to be taken (the oubliette's pit, OR-7923): no chandler's is within reach.
    expect(SceneTold.dark({ ...bare, exits: [] }, ['No light'])).toBeUndefined();
    expect(SceneTold.dark({ ...bare, exits: [{ ...way, blocked: 'Sheer walls.' }] }, ['No light'])).toBeUndefined();
  });
});

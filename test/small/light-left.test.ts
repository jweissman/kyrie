import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { ScreenModel } from '../../src/ui/screen-model';

// A search the light will not last through is said so beside it (CO-12: a torch, then a candle, burned out in one
// search with no word before). Not barred: another light may be lit. Said as the light giving out, never a trap (cold
// play 3, CL-16: "Search here" in the rats' nest marked danger and trap, and the torch guttered).
const cellar = `
  Place cellar "the cellar" is room underground.
  Company party "You" of 1 at cellar.
  Initially Assert unlit(cellar).`;
const search = (t: Tiny) => ScreenModel.build(t.campaign).camp.find(a => a.does === 'search');
describe('a search in a failing light', () => {
  it('says the light will give out first, and is not barred', async () => {
    const t = await Tiny.start(cellar, { horizon: ['services'], unread: true });
    await t.play('Pack › A torch › Light');
    expect(search(t)?.about ?? '').not.toMatch(/give out first/);
    for (let i = 0; i < 12 && (ScreenModel.build(t.campaign).expedition.flame?.left ?? 99) >= 20; i++) {
      await t.play('Wait a while');
    }
    expect(ScreenModel.build(t.campaign).expedition.flame?.left).toBeLessThan(20);
    expect(search(t)?.risk).toBeUndefined();
    expect(search(t)?.gutters).toMatch(/^The torch has \d+ minutes left: it will give out first\.$/);
    expect(search(t)?.about).toMatch(/The torch has \d+ minutes left: it will give out first\./);
    expect(search(t)?.disabled).toBeUndefined();
  });
});

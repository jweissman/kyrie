import { describe, expect, it } from 'bun:test';
import { CoastLed } from './support/coast-led';
import { DeclaredAsValues } from './support/declared-as-values';
import type { Page } from './support/page-census';
import { LazyS0 } from './support/lazy-s0';
import { PageKinds } from './support/page-kinds';
import { PageWalks } from './support/page-walks';

// The week's (test/lanes.json): what four specs of the night hold of a country or two, held of more.
// - test/generated-ir, over kite and a1 each night.
describe('a drawn country\'s declarations made as values', () => {
  it('makes the module and the game the text makes, in six countries more', async () => {
    await DeclaredAsValues.held(['thorn', 'wren', 'kahitude', 'mere', 'ember', 'iscoed']);
  }, 900000);
});
// - test/features/world/gold-to-the-deep, each night of the sea-halls by the strand; here of the drowned cisterns down
//   the cliff, whose own levels test/first-deep-held reads each night.
describe('World › Gold to the deep, on another coast', () => {
  it('leads every life on coast18 by gold into the deep, and a first expedition home', () => CoastLed.down('coast18'),
    600_000);
});
// - test/one-menu-census, over two lives and a counter's trade each night; here over three lives more, to the same
//   ratchets.
const walked: Page[] = [];
describe('every page of three lives more, by its kind', () => {
  for (const life of PageWalks.weekly) {
    it(`${life.name}: walked through the page's own host`, async () => {
      const w = await PageWalks.life(life);
      walked.push(...w.pages);
      expect(w.frames).toBeGreaterThan(PageWalks.steps);
    }, 300000);
  }
  it('holds each kind\'s items past four, phantoms, repeated intentions and lists to their ratchets', () => {
    // The one page let by is of the night's lives, so none is of these.
    PageKinds.held(walked, ['rest', 'self', 'lens', 'talk'], 0);
  });
});
// - test/lazy-placements, of a small world each night; here of s0 over two hundred hours.
describe('s0, its far placements held back', () => {
  it('installs none of them, is the same to the company meanwhile, and each is, taken up, what it would have been',
    () => LazyS0.held(), 600000);
});

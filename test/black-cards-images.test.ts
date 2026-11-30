import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { Figures } from '../web/reader/creation/figures';

// The black cards as the owner gave them (assets/cards.png, 29 November, late) and as the page reads them
// (Figures.src): the same bytes, three cells of 128 by 200 one above another. It reads assets/, so it is the images
// lane's (test/lanes.json): CI's images job, on a full checkout, with KYRIE_IMAGES=1.
describe.skipIf(!process.env.KYRIE_IMAGES)('the black cards', () => {
  it('are the owner\'s sheet, byte for byte, three cards high', () => {
    const own = readFileSync('assets/cards.png'), page = readFileSync(`web/reader/${Figures.src('cards')}`);
    expect(page.equals(own)).toBe(true);
    expect([own.readUInt32BE(16), own.readUInt32BE(20)]).toEqual([128, 600]);
  });
  // Aphrodite and Winter (the owner, 29 November, night): a sheet each, one card of 128 by 200, as the page reads it.
  it('are the owner\'s Aphrodite and Winter, byte for byte, a card each', () => {
    for (const id of ['aphrodite', 'winter']) {
      const own = readFileSync(`assets/${id}.png`), page = readFileSync(`web/reader/${Figures.src(id)}`);
      expect([id, page.equals(own)]).toEqual([id, true]);
      expect([own.readUInt32BE(16), own.readUInt32BE(20)]).toEqual([128, 200]);
    }
  });
});

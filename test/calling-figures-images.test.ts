import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { Figures } from '../web/reader/creation/figures';

// The callings' figures as the owner gave them (assets/classes.png, 28 November, evening) and as the page reads them
// (Figures.src): the same bytes, seven 64-pixel cells one above another (the priest, the cleric's, the seventh: 10
// December). It reads assets/, so it is the images lane's (test/lanes.json): CI's images job, on a full checkout, with
// KYRIE_IMAGES=1.
describe.skipIf(!process.env.KYRIE_IMAGES)('the callings\' figures', () => {
  it('are the owner\'s sheet, byte for byte, seven square cells high', () => {
    const own = readFileSync('assets/classes.png'), page = readFileSync(`web/reader/${Figures.src('callings')}`);
    expect(page.equals(own)).toBe(true);
    expect([own.readUInt32BE(16), own.readUInt32BE(20)]).toEqual([64, 448]);
  });
});

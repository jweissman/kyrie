import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { BoardLabels } from '../../web/reader/board/board-labels';

// A sign on the map stands centred over its place and is held inside the safe zone by one width, whatever its plate
// (OR-10656): every rule of the sheet that sizes a plate gives it that room across, by its margins where it is smaller.
// A road's plate had been reckoned by its height, 21 px of the 27 it takes, so that a road held at the right edge at
// 390 stood 6 px past it.
const css = readFileSync(join(import.meta.dir, '../../web/reader/book.css'), 'utf8');
const plates = [...css.matchAll(/(\.board-sign[^\s{,]*) i \{([^}]*)\}/g)].flatMap(([, sign, body]) => {
  const width = /(?:^|[\s;])width: (\d+)px/.exec(body!)?.[1], margin = /margin: 0 (\d+)px/.exec(body!)?.[1] ?? '0';
  return width ? [{ sign: sign!, across: Number(width) + 2 * Number(margin) }] : [];
});
describe('a sign\'s plate on the map', () => {
  it('takes the same room across, a road\'s and one only heard of as any other', () => {
    expect(plates.map(p => p.sign)).toEqual(['.board-sign', '.board-sign[data-known="heard"]', '.board-sign.way']);
    expect(plates.filter(p => p.across !== BoardLabels.HALF * 2)).toEqual([]);
  });
});

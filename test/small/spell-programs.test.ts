import { expect, test } from 'bun:test';
import { PiecePainter } from '../../web/effects/spells/piece-painter';

// Words that the card's language keeps to itself and a person would well name a thing by: each has been used once by
// mistake, or would be.
const words = [
  'out long short half fixed input output patch sample smooth flat common filter active extern static using cast',
  'volatile inline template this union goto switch default resource sampler superp packed partition noise1 noise2',
  'noise3 noise4',
].join(' ').split(' ');
const kept = new RegExp(String.raw`\b(?:float|int|vec[234]|,)\s+(?:\w+ = [^;,]+, )*(${words.join('|')})\b`);
test('no program of a spell names a thing by a word that its language keeps', () => {
  for (const [name, source] of Object.entries(PiecePainter.sources)) {
    const named = source.replace(/\/\/[^\n]*/g, '').match(/\b(?:float|int|vec[234]) [^;(]+/g) ?? [];
    for (const all of named) { expect([name, all.match(kept)?.[1]]).toEqual([name, undefined]); }
  }
});
test('every kind of piece has its place among those that fly over everybody, or it would not be drawn there', () => {
  const kinds: readonly string[] = PiecePainter.kinds;
  expect([...kinds].sort()).toEqual(Object.keys(PiecePainter.sources).sort());
});

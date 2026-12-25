import { describe, expect, it } from 'bun:test';
import { StandingWords } from '../scripts/census/standing-words';
import { Ratchets } from '../scripts/ratchet-ledger';

// The openings and every template of the generated country, read as written for words that do not know the world
// (OR-10380, OR-10381: scripts/census/standing-words.ts): each shape no more than the count kept, a fall written back
// (`--write`). No world is drawn, so no draw moves it. What each shape finds is test/small/standing-words.
// What does not read fell from 42 to 32 on 25 December: a templated thing whose name is put in whole ({!name}) is read
// as the thing it is (AsWritten.alone).
describe('the standing words of the openings and the generated country', () => {
  it('say nothing is so that an act or a rule there can change unknown to them, beyond the count kept', () => {
    const written = StandingWords.held();
    expect(new Set(written.map(w => w.file)).size).toBeGreaterThan(70);
    expect(new Set(written.flatMap(w => w.unread.map(u => `${w.file} ${u}`))).size).toBeLessThanOrEqual(32);
    const found = StandingWords.census(written);
    const said = [...found].flatMap(([file, fs]) => fs.map(f => `${file} ${f.shape} ${f.id}: ${f.text}`));
    const kept = Ratchets.group('standing-words');
    const over = Object.entries(StandingWords.counts(found)).filter(([shape, n]) => n > (kept[shape] ?? 0));
    expect(over.length ? { over, said } : { over: [], said: [] }).toEqual({ over: [], said: [] });
  }, 60000);
});

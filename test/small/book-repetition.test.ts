import { describe, expect, it } from 'bun:test';
import { BookRepetition } from '../../scripts/book-repetition';
import { Ratchets } from '../../scripts/ratchet-ledger';

// The books slim and honest (the owner, 24 December: "I'd prefer slim/honest than repetitious"; OR-9872): in each
// chapter of the encyclopedia, the clauses three entries or more tell alike may only fall, a fall written back
// (`bun scripts/book-repetition.ts --write`) so that the count holds the gain.
describe('the books\' repetition', () => {
  const kept = Ratchets.group(BookRepetition.prefix), reading = BookRepetition.read(), now = reading.repeated;
  it('tells nothing again more often than it did, chapter by chapter', () => {
    expect(Object.entries(now).filter(([id, n]) => n > (kept[id] ?? 0)).map(([id, n]) => `${id} ${n} (kept ${kept[id]})`))
      .toEqual([]);
  });
  it('keeps no count above what is told, where it fell', () => {
    expect(Object.entries(now).filter(([id, n]) => n < (kept[id] ?? 0)).map(([id, n]) => `${id} kept ${kept[id]}, now ${n}`))
      .toEqual([]);
  });
  it('tells a condition by its link, never its definition again (OR-9870)', () => {
    const told = reading.told.map(([clause]) => clause);
    expect(told.filter(c => /^(Petrified|Frightened|Paralyzed|Blessed|Stunned):/.test(c))).toEqual([]);
    expect(told.filter(c => /spell of the \w+ level|-level slot/.test(c))).toEqual([]);
  });
});

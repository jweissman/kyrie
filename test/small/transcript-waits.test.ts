import { describe, expect, it } from 'bun:test';
import { TranscriptWriter } from '../../src/cli/transcript-writer';
import type { Journey } from '../../src/session/journey';

// A journey written out (`bin/kyrie transcripts`) had a long wait as a column of "An hour passes.", a chapter's and
// a rule's words lost among them (AU-50, A Voice for Hexworth's friction). The waits that tell nothing are counted in
// one line, and a wait that tells something keeps its words. In play each hour is still its own act and line.
const step = (label: string, page: string) => ({ label, page });
const written = (...taken: { label: string; page: string }[]) =>
  TranscriptWriter.lines({ taken } as unknown as Journey, 'The mould stands by the kiln.').filter(l => l);
describe('a journey written out', () => {
  it('counts the waits in which nothing is told in one line, and keeps the words of a wait that tells', () => {
    const quiet = [step('Wait an hour', 'An hour passes.'), step('Wait an hour', 'Time passes.'), step('Wait', '')];
    expect(written(...quiet, step('Wait an hour', 'The mould is baking.'), step('Wait an hour', 'An hour passes.'),
      step('Lift the mould', 'It rings.'))).toEqual(['*(The first page)*', 'The mould stands by the kiln.',
      '*(3 waits in which nothing is told)*', '**Wait an hour**', 'The mould is baking.',
      '*(1 wait in which nothing is told)*', '**Lift the mould**', 'It rings.']);
  });
  it('keeps an act that is no wait though its page says only that time passes', () => {
    expect(written(step('Sit by the kiln', 'An hour passes.'))).toEqual(['*(The first page)*',
      'The mould stands by the kiln.', '**Sit by the kiln**', 'An hour passes.']);
  });
});

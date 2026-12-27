import { describe, expect, it } from 'bun:test';
import { Words } from '../../src/presentation/words';

// What someone is, in the line under their name as the company talks with them: as far as its first clause, and never
// cut between two words said of the same noun. "A grey" stood under Garrick Thorne and "A big" under Oswy Hart, by
// their commas (returner-v3-1, P82; OR-12344).
describe('the line under a name', () => {
  it('ends at the first clause', () => {
    expect(Words.role('the steward, who keeps the keys of the undercroft')).toBe('The steward');
    expect(Words.role('a woodwright at Streamvillage, who trades in what the woods give')).toBe('A woodwright at Streamvillage');
    expect(Words.role('a puppet-man, between acts')).toBe('A puppet-man');
  });
  it('keeps two words of one noun together', () => {
    expect(Words.role('a grey, broad old man with a famous sword he no longer draws'))
      .toBe('A grey, broad old man with a famous sword he no longer draws');
    expect(Words.role('a big, soft-spoken hunter, who brings the house its venison')).toBe('A big, soft-spoken hunter');
  });
});

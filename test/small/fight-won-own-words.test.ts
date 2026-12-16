import { describe, expect, it } from 'bun:test';
import { FightEnd } from '../../src/fight-end';

// A fight won told in its own words (the lead's ruling on OR-8133, 21 December): "The fight is won." had been told
// word for word at the end of every fight, nine times over the repetition census's gold walk. Its end now says over
// whom it was won and whether the company came out unhurt, from the fight's own end (Battle.finish: beaten, unhurt),
// so the same fight is told the same way and two fights as they went (test/small/second-assault: the barrow-king's
// and the barrow-thane's, each its own).
describe('a fight won', () => {
  it('is told over whom and how, from its own end', () => {
    expect(FightEnd.won({})).toBe('The fight is won.');
    expect(FightEnd.won({ beaten: ['Rat 1', 'Rat 2'], unhurt: true })).toBe('The fight is won over the rats without a wound.');
    expect(FightEnd.won({ beaten: ['the barrow-thane'] })).toBe('The fight is won over the barrow-thane.');
    expect(FightEnd.won({ beaten: ['a wolf'] })).toBe('The fight is won over the wolf.');
    expect(FightEnd.won({ beaten: ['the grave-warden', 'Rat 1'] })).toBe('The fight is won over the grave-warden and the rest.');
    expect(FightEnd.won({ beaten: ['Morrow'] })).toBe('The fight is won over Morrow.');
  });
});

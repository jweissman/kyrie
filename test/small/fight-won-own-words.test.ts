import { describe, expect, it } from 'bun:test';
import { FightEnd } from '../../src/fight-end';
import type { CombatEvent, Fighter } from '../../src/model';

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
    // A band's members by the band, never by their place in it (OR-11490).
    expect(FightEnd.won({ beaten: ["The second of the king's men", "The first of the king's men"] }))
      .toBe("The fight is won over the king's men.");
    expect(FightEnd.won({ beaten: ["The third of Skell's sons", 'Rat 1'] }))
      .toBe("The fight is won over Skell's sons and the rest.");
  });
  // A wound healed before the end is a wound still (impatient-presser-v3-1, P42, OR-10181): Tam bitten for 5 by the
  // wolves, healed whole by his second wind, had been told "won … without a wound".
  it('never says without a wound of a company wounded in it, healed or not', () => {
    const f = (id: string, team: string, hp: number): Fighter =>
      ({ id, name: id, team, hp, maxHp: 16 }) as unknown as Fighter;
    const fighters = [f('tam', 'fighters', 16), f('Wolf 1', 'monsters', 0)];
    const bite: CombatEvent = { type: 'damage', turn: 2, actor: 'Wolf 1', target: 'tam', rolled: 5, amount: 5, hp: 11 };
    const end = (h: CombatEvent[]) => FightEnd.ended(fighters, { turn: 4, outcome: 'fighters', reason: 'elimination' }, h);
    expect([end([]).unhurt, end([bite]).unhurt, end([{ ...bite, target: 'Wolf 1' }]).unhurt]).toEqual([true, undefined, true]);
  });
});

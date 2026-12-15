import { describe, expect, it } from 'bun:test';
import { Morale } from '../../src/rules/morale';
import type { CombatEvent, Fighter } from '../../src/model';

// A bout's end tells each fallen as their side fared (OR-8730): the beaten side's yield, the winner's come round. The
// oubliette's yard: Nest fell to Morrow's axe at the second turn, one of three, so the company fought on; Wenna felled
// Morrow at the eighth, and Nest, left with a little life as every fallen is, had been said to be beaten and to yield
// in the company's win, then read as dead when she healed herself.
const fighter = (id: string, team: 'fighters' | 'goblins', hp: number) => ({ id, team, hp }) as unknown as Fighter;
const ended = (fighters: Fighter[]) => {
  const events: CombatEvent[] = [];
  const outcome = Morale.yielded(fighters, new Set(fighters.map(f => f.id)), { events, turn: 8 });
  return { outcome, said: events.map(e => e.type === 'revive' ? `${e.target} ${e.detail}` : e.type) };
};
describe('a bout\'s end', () => {
  it('has the beaten side yield and the winner\'s fallen come round', () => {
    expect(ended([fighter('nest', 'fighters', 0), fighter('wenna', 'fighters', 9), fighter('aled', 'fighters', 4),
      fighter('morrow', 'goblins', 0)])).toEqual({ outcome: 'fighters', said: ['nest comes round', 'morrow yields'] });
  });
  it('has both yield where both are beaten at once', () => {
    expect(ended([fighter('nest', 'fighters', 0), fighter('morrow', 'goblins', 0)]))
      .toEqual({ outcome: 'draw', said: ['nest yields', 'morrow yields'] });
  });
  it('goes on while neither side has lost more than half', () => {
    expect(ended([fighter('nest', 'fighters', 0), fighter('wenna', 'fighters', 9), fighter('aled', 'fighters', 4),
      fighter('morrow', 'goblins', 7)])).toEqual({ outcome: undefined, said: [] });
  });
});

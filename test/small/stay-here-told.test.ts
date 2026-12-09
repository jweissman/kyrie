import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// A companion asked to stay, or to come on, answers in their own name, whoever they are (OR-7001: on s0 "Ask Thea to
// stay here" had been answered with no words at all, where Lambert, with a line of his own, said he went his way).
const yard = `Place yard "the yard" is room at 0, 0. Company party "You" of 1 at yard.
Person thea "Thea" at yard { Role "a hired sword". Ancestry human. Level 1. Peaceable. Pronouns she. }
Initially Assert travelsWith(thea, party).`;
describe('a companion asked to stay, and to come on', () => {
  it('answers each in their own name', async () => {
    const t = await Tiny.start(yard, { horizon: [] });
    const told = () => t.journey.taken.at(-1)?.told ?? '';
    await t.play('Ask Thea to stay here');
    expect(told()).toContain('Thea stays here, to wait for you.');
    await t.play('Ask Thea to come on again');
    expect(told()).toContain('Thea takes up a place beside you again.');
  }, 30000);
});

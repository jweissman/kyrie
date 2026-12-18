import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Guarded } from '../../src/presentation/guarded';

// A band beyond the company said as many (OR-10191; impatient-presser-v3-1, P79: "The adit: the goblins is beyond it").
describe('a keeper beyond the company, said', () => {
  it('is said as many where the band is', async () => {
    const t = await Tiny.start(`
      Place yard "the yard" is room at 0, 0.
      Company party "You" of 1 at yard.
      Person wolves "the wolves" at yard { Role "grey wolves". Species wolf. Level 1. Numbers 3. Pronouns they. }
      Person boar "the boar" at yard { Role "a boar". Species boar. Level 1. }
      Goal false.`, { horizon: ['inhabitants'] });
    expect([Guarded.many(t.campaign, 'the wolves'), Guarded.many(t.campaign, 'the boar')]).toEqual([true, false]);
    expect(Guarded.said('the adit', 'the wolves', true))
      .toBe('The adit: the wolves are beyond it, and beyond the company as it is; more hands, or more seasoning, first.');
  });
});

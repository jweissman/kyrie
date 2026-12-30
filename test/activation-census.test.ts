import { describe, expect, it } from 'bun:test';
import { ActivationCensus } from '../scripts/activation-census';

describe('content-activation census', () => {
  it('counts executable spells offered by installed calling plans as reachable', () => {
    // None at all: until 30 December it asked that twelve named were not all unnamed together, which eleven of them
    // unnamed would have passed (OR-13829).
    expect(ActivationCensus.unnamedAbilities()).toEqual([]);
  });
});

import { describe, expect, it } from 'bun:test';
import places from '../data/generation/tables/places.json';
import { ActivationCensus } from '../scripts/activation-census';

describe('content-activation census', () => {
  it('counts executable spells offered by installed calling plans as reachable', () => {
    // None at all: until 30 December it asked that twelve named were not all unnamed together, which eleven of them
    // unnamed would have passed (OR-13829).
    expect(ActivationCensus.unnamedAbilities()).toEqual([]);
  });
  it('counts a building a land has by its table as reachable, since a country of that land is given it', () => {
    const unlisted = ActivationCensus.unlisted();
    for (const id of Object.values(places.landStructure.groups).flat()) { expect(unlisted).not.toContain(id); }
  });
});

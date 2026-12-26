import { describe, expect, it } from 'bun:test';
import { QuarterImports } from '../../src/world/quarter-imports';
import type { BundleRequest } from '../../src/campaign/module-bundle';

// A scenario's place in a town opens off the heart of its quarter (OR-8150): bound by `@<town>.<quarter>_quarter`,
// which names nothing until the country's lines are made; then to the heart they say (CountryPlan.hearts), else the
// green, and that heart said to be exported by the country's module so that the scenario can import it. No world.
const hearts = { s1_edge: 's1_fields', s1_green: 's1_green', s1_market: 's1_q_market_way' };
describe('a scenario\'s quarter import', () => {
  it('is bound to the heart of the quarter the country wrote, else to the green, and the heart exported', () => {
    const circus: BundleRequest = { id: 'circus', bundle: 'circus/module.json', imports: {
      green_a: 'region.s1_green', edge_a: 'region.s1_edge_quarter', market_a: 'region.s1_market_quarter',
      waterside_a: 'region.s1_waterside_quarter' } };
    const exported = QuarterImports.bind([circus], hearts);
    expect(circus.imports).toEqual({ green_a: 'region.s1_green', edge_a: 'region.s1_fields',
      market_a: 'region.s1_q_market_way', waterside_a: 'region.s1_green' });
    expect(exported).toEqual({ s1_fields: 's1_fields', s1_q_market_way: 's1_q_market_way' });
  });
});

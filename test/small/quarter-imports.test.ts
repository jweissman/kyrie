import { describe, expect, it } from 'bun:test';
import { QuarterImports } from '../../src/world/quarter-imports';
import type { BundleRequest } from '../../src/campaign/module-bundle';

// A scenario's place in a town opens off the heart of its quarter (OR-8150): bound by `@<town>.<quarter>_quarter`,
// which names nothing until the country is written; then to the heart the country says (heartOf), else the green, and
// that heart exported by the country's module so that the scenario can import it. Read as files, no world.
const root = 'world-x', files = (): Record<string, string> => ({
  [`${root}/region/module.json`]: JSON.stringify({ exports: { s1_green: 's1_green' } }),
  [`${root}/region/region.kyr`]: '  Initially Assert heartOf(s1_q_edge, s1_fields).\n  Initially Assert heartOf(s1_q_green, s1_green).',
  [`${root}/region/region.ir.json`]: '{"kyr":"  Initially Assert heartOf(s1_q_market, s1_q_market_way)."}',
});
describe('a scenario\'s quarter import', () => {
  it('is bound to the heart of the quarter the country wrote, else to the green, and the heart exported', () => {
    const written = files(), circus: BundleRequest = { id: 'circus', bundle: 'circus/module.json', imports: {
      green_a: 'region.s1_green', edge_a: 'region.s1_edge_quarter', market_a: 'region.s1_market_quarter',
      waterside_a: 'region.s1_waterside_quarter' } };
    QuarterImports.bind([circus], written, root);
    expect(circus.imports).toEqual({ green_a: 'region.s1_green', edge_a: 'region.s1_fields',
      market_a: 'region.s1_q_market_way', waterside_a: 'region.s1_green' });
    const exported = (JSON.parse(written[`${root}/region/module.json`]!) as { exports: Record<string, string> }).exports;
    expect(Object.keys(exported).sort()).toEqual(['s1_fields', 's1_green', 's1_q_market_way']);
    // Written again (the inn's count), the imports already bound keep their hearts exported.
    const again = files();
    QuarterImports.bind([circus], again, root);
    expect(Object.keys((JSON.parse(again[`${root}/region/module.json`]!) as { exports: object }).exports))
      .toContain('s1_fields');
  });
});

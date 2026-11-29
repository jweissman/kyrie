import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Features } from '../../scripts/features';
import { FeatureCoverage } from '../../scripts/features/coverage';

// The first principle of housekeeping (the owner, 29 November: "all features on the map should have a
// representative"; doc/architecture/registers.md): every capability of the map has a met scenario whose proof holds.
// The capabilities without one are kept in doc/architecture/feature-census.json; a new one fails here (a capability
// added to the map arrives with its representative), and so does one listed that has found its representative, so
// that the count only falls, each time on purpose (`bun scripts/features.ts census --write`). Every aspect says a
// count.
describe('the feature census', () => {
  const kept = JSON.parse(readFileSync(join(Features.root, Features.census), 'utf8')) as { unrepresented: string[] };
  const covered = Features.covered(), lacking = covered.filter(c => !c.represented).map(c => c.id);
  it('finds no capability without a representative that the ratchet does not list', () => {
    expect(lacking.filter(id => !kept.unrepresented.includes(id))).toEqual([]);
  });
  it('lists none that has found its representative, nor one the map no longer has', () => {
    expect(kept.unrepresented.filter(id => !lacking.includes(id))).toEqual([]);
  });
  it('says every aspect\'s coverage as a count, every capability in one', () => {
    const aspects = FeatureCoverage.aspects(covered);
    expect(aspects.map(a => a.n)).toEqual(['I', 'II', 'III', 'IV', 'V', 'VI']);
    expect(aspects.reduce((n, a) => n + a.capabilities, 0)).toBe(covered.length);
    expect(aspects.every(a => /^\d+ of \d+ represented · \d+ met · \d+ wanted · \d+ failing · \d+ bugs$/
      .test(FeatureCoverage.said(a)))).toBe(true);
    expect(Features.said(covered)[0]).toBe(`The feature map: ${covered.length} capabilities, `
      + `${covered.length - lacking.length} with a representative`);
  });
});

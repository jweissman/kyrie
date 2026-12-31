import { describe, expect, it } from 'bun:test';
import { FeatureFiles } from '../../scripts/features/file';
import { Haystack } from '../../scripts/haystack';
import { FeatureCoverage } from '../../scripts/features/coverage';
import { SpecAudit } from '../../scripts/spec-audit';
import { readFileSync } from 'node:fs';

describe('haystack', () => {
  it('builds the expensive-spec audit from recorded timings', () => {
    expect(SpecAudit.main([])).toBe(0);
    expect(readFileSync('doc/architecture/mission-21/spec-audit.md', 'utf8')).toContain('# The expensive specs, audited');
  });
  it('selects the same canonical issues and can filter them', () => {
    const all = Haystack.rows();
    expect(all.length).toBeGreaterThan(0);
    const selected = Haystack.selected(Haystack.options(['--kind', 'defect', '--state', 'open']));
    expect(selected.length).toBeGreaterThan(0);
    expect(selected.every(r => Haystack.kind(r) === 'defect' && r.state === 'open')).toBe(true);
  });

  it('inserts a defect in its aspect table without changing the other aspects', () => {
    const text = '# bugs\n\n## 1. I Play\n\n| id | what | status | pri | capability |\n'
      + '|---|---|---|---|---|\n| AA-01 | old | open | P1 | one |\n\n## 2. II World\n';
    const next = Haystack.insertAspect(text, 'I', '| AA-02 | new | open | P2 | one |');
    expect(next).toContain('| AA-01 | old | open | P1 | one |\n| AA-02 | new | open | P2 | one |');
    expect(next.endsWith('## 2. II World\n')).toBe(true);
  });

  it('makes mutations dry runs unless apply is explicit', () => {
    expect(Haystack.options(['issue', 'remove', '--id', 'AA-01']).flags.has('apply')).toBe(false);
    expect(Haystack.options(['issue', 'remove', '--id', 'AA-01', '--apply']).flags.has('apply')).toBe(true);
  });

  it('derives one gold verification from bronze evidence through silver facts', () => {
    const bronze = Haystack.bronze(), silver = Haystack.silver(bronze), gold = Haystack.gold(silver);
    expect(bronze.capabilities.length).toBeGreaterThan(0);
    expect(silver.covered.length).toBe(bronze.capabilities.length);
    expect(gold.stats.met).toBeGreaterThan(0);
    expect(gold.stats.ratchetSources).toBe(bronze.ratchets.length);
    expect(gold.dimensions).toEqual(expect.objectContaining({ planning: expect.any(Number),
      proofs: expect.any(Number), census: expect.any(Number), ratchets: expect.any(Number) }));
  });

  // Left out for want of a number, 2,494 of 3,494 had made `hs readiness` call 64 capabilities unstarted that have
  // something proved (OR-14103).
  it('hands haystack every met scenario, with a number or by its title, as proved and as delivered', () => {
    const ran = Bun.spawnSync(['bun', 'scripts/haystack-provider.ts']).stdout.toString();
    const { items, pins } = JSON.parse(ran) as { items: { id: string; state: string }[];
      pins: { id: string; capability: string; proofs: { test: string }[] }[] };
    const proved = new Set(pins.flatMap(p => p.proofs.map(at => `${p.capability}: ${at.test}`)));
    const met = Haystack.bronze().files.flatMap(f => f.scenarios.filter(FeatureFiles.met)
      .map(s => `${f.capability}: ${FeatureFiles.named(s)}`));
    expect(met.filter(said => !proved.has(said))).toEqual([]);
    const closed = new Set(items.filter(item => item.state === 'closed').map(item => item.id));
    expect(pins.filter(p => p.id.includes('/') && !closed.has(p.id)).map(p => p.id)).toEqual([]);
  });
  it('finds and parses every JSON ratchet source', () => {
    const sources = Haystack.ratchetSources();
    expect(sources.some(r => r.path === 'ratchets.json')).toBe(true);
    expect(sources.some(r => r.path === 'scripts/quantity/baseline.json')).toBe(false);
    expect(sources.some(r => r.path === 'doc/architecture/feature-census.json')).toBe(true);
    expect(sources.every(r => r.valid)).toBe(true);
  });

  it('recognizes the two gated CI suites without admitting an always skipped suite', () => {
    const calls = FeatureCoverage.calls(`
      describe.skipIf(!process.env.KYRIE_BROWSER)('browser', () => {});
      describe.skipIf(!process.env.KYRIE_IMAGES)('plates', () => {});
      describe.skipIf(true)('never', () => {});
      it.skip('missing', () => {});
    `);
    expect(calls.map(c => c.words)).toEqual(['browser', 'plates', 'missing']);
    expect(calls.at(-1)?.how).toBe('skip');
  });

  it('reads literal parameterized pins as their executable case names', () => {
    const calls = FeatureCoverage.calls(`it.each([[1280, 800], [390, 844]] as const)(
      'at %i by %i it holds', (width, height) => width + height);`);
    expect(calls.map(c => c.words)).toEqual(['at 1280 by 800 it holds', 'at 390 by 844 it holds']);
  });
});

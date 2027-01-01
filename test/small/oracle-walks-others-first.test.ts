import { describe, expect, it } from 'bun:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { KyrOracleCensus } from '../../scripts/kyr-oracle';
import { Tiny } from '../support/tiny';

// The reference beside the host (KyrOracle), where a step of the company's brings on a rule of the fragment's own that
// moves another: Rook, written before the company in the file, had been asked after first, and no way of his led there
// (the nightly's kyr lint, 27 December; OR-12936).
const cellars = `
  Place yard "the yard" is room outdoors. Place cellar "the cellar" is room outdoors. Place den "the den" is room outdoors.
  Passage steps "the stone steps" is path between yard and cellar.
  Person rook "Captain Rook" at den { Role "a sell-sword". Ancestry human. Peaceable. }
  Company party "You" of 1 at yard.
  Rule comes when at(party, cellar) once { Retract at(rook, den). Assert at(rook, yard). }
  Goal false.`;
describe('the reference beside the host', () => {
  it('agrees where the company\'s own step brings on a rule that moves another', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'oracle-')), kept = process.env.KYR_ORACLE, out = join(dir, 'oracle.jsonl');
    try {
      process.env.KYR_ORACLE = out;
      const t = await Tiny.start(cellars, { horizon: [], unread: true });
      await t.perform('go(t__steps,t__cellar)');
      expect(t.where('rook')).toBe('t__yard');
      expect(KyrOracleCensus.read(out).map(v => [v.verdict, v.steps, v.why])).toEqual([['agree', 1, undefined]]);
    } finally {
      if (kept === undefined) { delete process.env.KYR_ORACLE; } else { process.env.KYR_ORACLE = kept; }
      rmSync(dir, { recursive: true });
    }
  });
});

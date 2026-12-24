import { beforeAll, describe, expect, it } from 'bun:test';
import { ActScan } from './support/act-scan';
import type { Journey } from '../src/session/journey';

// The hard scan on s4, a census seed (where the deep's newcomers met the pump's dwellers, OR-1950): no reachable act
// throws (the owner, 30 November;
// doc/architecture/rca/2026-11-30-ambiguous-command.md (archived: docs-compact-2026-12-28)). The world installed whole,
// a lit warrior stood in every place holding every means its acts need, the rows presented at each and each distinct
// act performed once and undone (ActScan): no two offers of one public id, no offer pruned, no throw. Some minutes:
// CI's suite and the night's (test/lanes.json); its fragment is test/small/act-scan.
describe('no reachable act throws on s4', () => {
  let j: Journey;
  beforeAll(async () => { j = await ActScan.life('s4'); ActScan.screens = false; }, 120000);
  it('presents every place\'s acts and performs each, and none collides, is pruned or throws', async () => {
    const r = await ActScan.scan(j);
    expect(ActScan.said(r.found)).toEqual([]);
    expect(r.gone).toEqual([]);
    expect(r.places).toBeGreaterThan(300);
    expect(r.performed).toBeGreaterThan(100);
  }, 900000);
});

import { describe, expect, it } from 'bun:test';
import { WorldAssembler } from '../src/world/world-assembler';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { Countries } from '../src/world/countries';

// The Ridge Race in a world that goes on: a province of the first country, placed after the others so that no way in
// placed before it moves.
describe('The Ridge Race, placed', () => {
  it('stands its way in to the south, clear of the others', async () => {
    expect(Countries.provinces.map(c => c.id)).toContain('ridgerace');
    const w = await WorldAssembler.assemble('kite', NodeBundleSource.shared), all = w.report.region.provinces ?? [];
    const province = all.find(p => p.country === 'ridgerace');
    expect(province?.name).toBe('Thackrow');
    expect(all.filter(p => p.gate.cell === province!.gate.cell).map(p => p.country)).toEqual(['ridgerace']);
  }, 120000);
});

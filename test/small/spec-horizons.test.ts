import { describe, expect, it } from 'bun:test';
import { SpecHorizons } from '../../scripts/spec-horizons';
import kept from '../../ratchets.json';

// The specs by horizon, held toward the cheapest (OR-407; the owner, 24 November: "just testing a tiny rule doesn't
// pull in the universe"): by the dearest thing each spec file starts (scripts/spec-horizons.ts: none, a tiny world on a
// declared horizon, one on the whole of the shared rules, one world, the corpus). A fragment declares its horizon
// (Tiny.start(kyr, { horizon: [...] })); the specs on a horizon only rise, and the tiny worlds on the whole shared
// rules only fall. The landing writes each count as it moves (scripts/ratchets.ts update); what moved it is in the log.
describe('the specs by horizon', () => {
  const now = SpecHorizons.census();
  it('moves no spec off its horizon, and starts no new tiny world on the whole of the shared rules', () => {
    expect(now.horizon).toBeGreaterThanOrEqual(kept['spec-horizons.horizon'].value);
    expect(now.rules).toBeLessThanOrEqual(kept['spec-horizons.rules'].value);
  });
});

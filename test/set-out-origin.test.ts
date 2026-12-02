import { describe, expect, it } from 'bun:test';
import '../src/canon/setting-install';
import '../src/paintings/presentation-install';
import { EngineHost } from '../web/engine/engine-host';
import type { Frame } from '../src/creation/protocol';

// A life set out from Play comes for the reason an address names (?origin=, OR-7123), as a world named does: the
// walks from the title (the Spectrum's, the painted first minutes) had met whatever reason the life was drawn by
// (35067d1e2) and could not ask for the one they were written for. A reason the country does not hold is not taken.
const set = async (origin?: string) => {
  const host = new EngineHost(() => undefined);
  await host.handle({ kind: 'world', seed: 'kite' });
  const f = await host.handle({ kind: 'set-out', rolled: true, ...origin ? { origin } : {} }) as Frame;
  return f.screen?.place?.id;
};
describe('a life set out from Play', () => {
  it('comes for the reason the address names, and for its own where the country holds no such reason', async () => {
    expect(await set('kin')).toBe('region__s2_approach');
    // kite's own life comes for its debt, from the shop (the drawn reason: CreationFlow.circumstance).
    expect(await set('nowhere')).toBe('region__s1_shop');
  }, 60000);
});

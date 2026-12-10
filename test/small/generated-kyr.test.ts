import { describe, expect, it } from 'bun:test';
import { GeneratedKyr } from '../../scripts/census/generated-kyr';
import { Ratchets } from '../../scripts/ratchet-ledger';

// Generated Kyr in the core (OR-8360): the places in the language and the runtime's core that write Kyr as text to be
// read back, by area (scripts/census/generated-kyr.ts), each count only falling, a fall written back
// (`bun scripts/census/generated-kyr.ts --write`) so that the count holds the gain. The scene lowering's head handed as
// values (SceneValues) was its first fall.
describe('generated Kyr in the core, read back, by area', () => {
  const kept = Ratchets.group('generated-kyr'), now = GeneratedKyr.readBack();
  it('gains none', () => {
    expect(Object.entries(now).filter(([k, n]) => n > (kept[k] ?? 0)).map(([k, n]) => `${k}: ${n} (was ${kept[k] ?? 0})`))
      .toEqual([]);
  });
  it('keeps no count above what is written, where it fell', () => {
    expect(Object.entries(kept).filter(([k, n]) => (now[k] ?? 0) < n).map(([k]) => k)).toEqual([]);
  });
});

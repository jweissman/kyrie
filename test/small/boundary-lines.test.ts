import { describe, expect, it } from 'bun:test';
import { BoundaryLines } from '../../scripts/boundary-lines';
import { Ratchets } from '../../scripts/ratchet-ledger';

// The source lines of each architectural boundary (OR-8482): the language, the runtime, the player, the setting's
// code, the clients in src and the web, each read by the layers the import lint knows. Each count may only fall, a
// fall written back (`bun scripts/boundary-lines.ts --write`) so that the count holds the gain.
describe('the source lines of each boundary', () => {
  const kept = Ratchets.group('boundary-lines'), now = BoundaryLines.count();
  it('gain none', () => {
    expect(Object.entries(now).filter(([k, n]) => n > (kept[k] ?? 0)).map(([k, n]) => `${k}: ${n} (was ${kept[k] ?? 0})`))
      .toEqual([]);
  });
  it('keep no count above what there is, where they fell', () => {
    expect(Object.entries(kept).filter(([k, n]) => (now[k as keyof typeof now] ?? 0) < n).map(([k]) => k)).toEqual([]);
  });
  it('count code, not blank lines or comments', () => {
    expect(BoundaryLines.lines('// a comment\n\nconst a = 1;\n/* a\n block */\n  return a;\n')).toBe(2);
    expect(BoundaryLines.of('web/reader/frame.tsx')).toBe('web');
    expect(BoundaryLines.of('packages/kyr-lang/src/world.ts')).toBe('lang');
  });
});

import { describe, expect, it } from 'bun:test';
import { BoundaryLines } from '../../scripts/boundary-lines';

// The source lines of each architectural boundary (OR-8482): the language, the runtime, the player, the setting's
// code, the clients in src and the web, each read by the layers the import lint knows. A fall is written back (`bun
// scripts/boundary-lines.ts --write`) so that the count holds the gain; a growth is said, never failed: a boundary's
// size is no defect, and a strict count would hold every feature branch until it took out as much as it put in (the
// lead's call, 10 December). The counts are read nightly.
describe('the source lines of each boundary', () => {
  const kept = BoundaryLines.kept(), now = BoundaryLines.count();
  it('say what has grown', () => {
    const grown = Object.entries(now).filter(([k, n]) => n > (kept[k] ?? 0)).map(([k, n]) => `${k}: ${n} (was ${kept[k] ?? 0})`);
    if (grown.length) { console.log(`boundary lines grown: ${grown.join(', ')}`); }
    expect(Object.keys(now).sort()).toEqual(Object.keys(kept).sort());
  });
  it('keep no count above what there is, where they fell', () => {
    expect(Object.entries(kept).filter(([k, n]) => (now[k as keyof typeof now] ?? 0) < n).map(([k]) => k)).toEqual([]);
  });
  it('write back the fallen alone, a grown one as it was kept', () => {
    const kept = { lang: 100, runtime: 200, web: 300 }, now = { lang: 90, runtime: 250, web: 300, player: 40 };
    expect(BoundaryLines.fallen(kept, now)).toEqual({ lang: 90, runtime: 200, web: 300, player: 40 });
  });
  it('count code, not blank lines or comments', () => {
    expect(BoundaryLines.lines('// a comment\n\nconst a = 1;\n/* a\n block */\n  return a;\n')).toBe(2);
    expect(BoundaryLines.of('web/reader/frame.tsx')).toBe('web');
    expect(BoundaryLines.of('packages/kyr-lang/src/world.ts')).toBe('lang');
  });
});

import { describe, expect, it } from 'bun:test';
import { ScriptKyr } from '../../scripts/census/script-kyr';
import { Ratchets } from '../../scripts/ratchet-ledger';

// The Kyr written beside the scene scripts (OR-9161): in each folder of data/ holding a .scene, its .kyr files' lines
// and its fences' lines (scripts/census/script-kyr.ts), each count only falling, a fall written back
// (`bun scripts/census/script-kyr.ts --write`). The oubliette is its script alone (OR-8097), at none.
describe('the Kyr written in script folders', () => {
  const kept = Ratchets.group('script-kyr'), now = ScriptKyr.census();
  it('gains none, in any folder, nor in a new one', () => {
    expect(Object.entries(now).filter(([k, n]) => n > (kept[k] ?? 0)).map(([k, n]) => `${k}: ${n} (was ${kept[k] ?? 0})`))
      .toEqual([]);
  });
  it('keeps no count above what is written, where it fell', () => {
    expect(Object.entries(kept).filter(([k, n]) => (now[k] ?? 0) < n).map(([k]) => k)).toEqual([]);
  });
  it('holds the oubliette at none', () => {
    expect(now['openings/oubliette']).toBe(0);
  });
  it('counts a fence\'s lines and not its comments', () => {
    expect(ScriptKyr.fenced('a\n```kyr\nRule r when x { }\n// why\n\n```\nb\n').filter(ScriptKyr.said)).toEqual(['Rule r when x { }']);
  });
});

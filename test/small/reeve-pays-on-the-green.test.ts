import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';

// The reeve pays for the sea-gate where she is told of it, on the town's green, and in no time: she had ridden out "to
// see for herself" and counted the crowns out "on the gatehouse sill", in one line of night talk in the town (GR-08).
const gate = readFileSync('data/goings-on/iscoed-gate/situation.kyr', 'utf8');
describe('the reeve\'s thirty crowns', () => {
  it('are counted out on the green, with no riding to the gatehouse and back', () => {
    expect(gate).toMatch(/Person reeve "[^"]+" at green \{/);
    const claims = [...gate.matchAll(/^ {2}Topic claim\w* with reeve .*\n\s+Says "(.*)"\.$/gm)].map(m => m[1]!);
    expect(claims.length).toBeGreaterThan(3);
    for (const said of claims) {
      expect(said).toContain('The reeve counts out thirty crowns.');
      expect(said).not.toMatch(/gatehouse|sill|rides?\b/);
    }
  });
});

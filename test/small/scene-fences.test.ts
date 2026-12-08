import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { SceneModules, SceneScript } from 'kyr-lang';
import { SceneLint } from '../../src/cli/scene-lint';

// No Kyr in a script (the owner, 9 December: "I think we should probably forbid Kyr fences unless they're absolutely
// required"; OR-8097): a fence is an error but where the allowlist names it, with the dialect gap it stands in for,
// and the allowlist only falls. The baseline of 9 December is the corpus's six; lower `kept` as one goes.
const kept = 6;
const walk = (d: string): string[] => [...new Bun.Glob('**/*.{scene,persona}').scanSync(d)].map(f => join(d, f))
  .filter(f => SceneModules.is(f));
describe('the Kyr fences in scripts', () => {
  const allowed = SceneLint.allowlist();
  it('are each allowed by name, with the gap they stand in for, and no more than were', () => {
    expect(allowed.length).toBeLessThanOrEqual(kept);
    expect(allowed.filter(a => !a.gap.trim())).toEqual([]);
    expect(walk('data').flatMap(f => SceneLint.fenced(f))).toEqual([]);
  });
  it('allow none that is gone', () => {
    const stale = allowed.filter(a => {
      try {
        const read = SceneScript.read(readFileSync(a.file, 'utf8'), a.file);
        return ![...read.lead, ...read.pages.flatMap(p => p.beats)].some(b => b.kind === 'fence' && b.line === a.from);
      } catch { return true; }
    });
    expect(stale).toEqual([]);
  });
  it('names a fence the allowlist does not', () => {
    expect(SceneLint.fenced('data/openings/oubliette/opening.scene')).toEqual([]);
  });
});

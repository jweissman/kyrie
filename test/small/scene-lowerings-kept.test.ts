import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { MercyPhrases, ModuleParser, SceneLowering, SceneMap } from 'kyr-lang';

// A folder's scene scripts are lowered once, kept by their texts' hash as a Kyr text's parse is (OR-8072): read again,
// the same scripts give the same Kyr, its lines placed at the script's (SceneMap), without lowering again; a script
// changed is lowered afresh; one that does not lower is never kept.
const phrases = MercyPhrases.library(readFileSync(join(import.meta.dir, '../../data/rules/scene.mercy'), 'utf8'),
  'scene.mercy');
const script = (n: number) => ['---', `id: kept${n}`, 'title: Kept', '---', '```kyr',
  'Place quay "the quay" is room at 0, 0 outdoors.',
  `Action pay(actor: group) "Pay the toll" { Requires able(actor) and not done(nope${n}). Time 1. }`, '```',
  'SCENE toll at quay', '*The toll-gate creaks.*', ''].join('\n');
describe('a scene script lowered once (OR-8072)', () => {
  it('is kept by its words: read again it gives the same Kyr, placed at the script\'s lines', () => {
    const text = script(Date.now()), files = [{ file: 'kept.scene', text }];
    const began = performance.now(), first = SceneLowering.lower(files, phrases), fresh = performance.now() - began;
    const at = performance.now(), again = SceneLowering.lower(files, phrases), kept = performance.now() - at;
    expect(again).toEqual(first);
    expect(again.modules[0]).not.toBe(first.modules[0]);
    expect(kept).toBeLessThan(fresh);
    const nope = ModuleParser.parse(again.modules[0]!.kyr).bound.acts.find(r => r.name.startsWith('nope'))!;
    expect(nope.authored).toMatchObject({ file: 'kept.scene', line: 7 });
    expect(SceneMap.of(again.modules[0]!.kyr)?.file).toBe('kept.scene');
  });
  it('lowers a changed script afresh, and keeps none that does not lower', () => {
    const one = SceneLowering.lower([{ file: 'kept.scene', text: script(1) }], phrases);
    const two = SceneLowering.lower([{ file: 'kept.scene', text: script(2) }], phrases);
    expect(two.modules[0]!.kyr).not.toBe(one.modules[0]!.kyr);
    const broken = [{ file: 'broken.scene', text: '---\nid: broken\n---\n# not a page\n' }];
    expect(() => SceneLowering.lower(broken, phrases)).toThrow();
    expect(() => SceneLowering.lower(broken, phrases)).toThrow();
  });
});

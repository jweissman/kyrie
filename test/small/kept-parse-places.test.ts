import { describe, expect, it } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { ModuleParser, SceneLowering, SceneMap, SceneModules } from 'kyr-lang';
import { CanonVocabulary } from '../../src/canon/canon-vocabulary';
import { SceneTexts } from '../../src/cli/scene-texts';

// A parse kept by its Kyr is handed to each reader in its own files (OR-8409): one folder of scripts lowered by two
// names (from the repository's root, and absolutely) lowers to the same Kyr, and each reader's parse says its acts
// written in the files it named, not in the first reader's (the parse store had handed the second the first's).
const root = resolve(import.meta.dir, '../..'), dir = 'data/adventures/tallow';
const read = (named: (f: string) => string) => {
  const files = readdirSync(join(root, dir)).filter(f => SceneModules.is(f)).sort()
    .map(f => ({ file: named(f), text: readFileSync(join(root, dir, f), 'utf8') }));
  // Those the canon's vocabulary alone reads (a module's own kinds of item it does not).
  return SceneLowering.lower(files, SceneTexts.phrases(root)).modules.flatMap(m => {
    try {
      return [{ file: m.file, acts: (ModuleParser.parseWithin(CanonVocabulary.context(), m.kyr).bound?.acts ?? [])
        .flatMap(a => a.authored ? [a.authored.file] : []) }];
    } catch { return []; }
  });
};
describe('a parse kept by its Kyr', () => {
  it('says its acts written in the files of the reader it is handed to', () => {
    for (const named of [(f: string) => `${dir}/${f}`, (f: string) => join(root, dir, f), (f: string) => `${dir}/${f}`]) {
      const modules = read(named);
      expect(modules.some(m => m.acts.length)).toBe(true);
      for (const m of modules) { expect(m.acts.filter(f => f !== m.file)).toEqual([]); }
    }
  });
  // Read first as Kyr no script is known for (the lint's, which had let its map go: OR-10972), it had been kept placed
  // nowhere, and the scene corpus's two lowerings then differed wherever that parse was kept on disk.
  it('says where its acts are written though its first reader knew of no script', () => {
    const kyr = 'Module kept_unplaced "Kept" { Entity green: place "the green". Action ring(actor: group, site: place) '
      + '"Ring the bell" {\n    Requires at(actor, site) and not done(ring). On success { Assert rung(actor). }\n  }\n  '
      + 'Relation rung(group). Goal false. }';
    const read = () => (ModuleParser.parseWithin(CanonVocabulary.context(), kyr).bound?.acts ?? [])
      .map(a => a.authored?.file);
    expect(read().length).toBeGreaterThan(0);
    expect(read().filter(f => f)).toEqual([]);
    SceneMap.keep(kyr, 'bell.scene', kyr.split('\n').map((_, i) => ({ line: i + 1, fence: true })), kyr);
    expect(new Set(read())).toEqual(new Set(['bell.scene']));
  });
});

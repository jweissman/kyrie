import { describe, expect, it } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { ModuleParser, SceneLowering, SceneModules } from 'kyr-lang';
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
});

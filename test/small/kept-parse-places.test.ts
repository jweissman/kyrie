import { describe, expect, it } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { DeclaredLines, ModuleParser, SceneLowering, SceneMap, SceneModules } from 'kyr-lang';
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
  // Two scripts of one folder whose lines are all values part to one text. The one read first let go of its map (a long
  // lint's), its parse was placed by the other's, which the parted text still named, and was kept so; its next reader
  // was given its own file and the other's lines (OR-11010: one script of the corpus differing in `bound`, by what had
  // filled the store).
  it('says the lines of its own script though its first reader had let that script go', () => {
    const front = '---\nid: twins\ntitle: The twins\n---\n';
    const files = [{ file: 'late.scene', text: `${front}// A line of the author's.\n// And another.\nEVENT late when `
      + 'done(ring_late)\n(Assert rung(late).)\n' }, { file: 'soon.scene', text: `${front}EVENT soon when done(ring_soon)\n`
      + '(Assert rung(soon).)\n' }];
    const lower = (fs: typeof files) => SceneLowering.lower(fs, SceneTexts.phrases(root)).modules;
    const lowered = lower(files), late = lowered[0]!, soon = lowered[1]!;
    const parted = (kyr: string) => DeclaredLines.within(kyr, []).text;
    expect(parted(late.kyr)).toBe(parted(soon.kyr));
    const read = (kyr: string) => (ModuleParser.parseWithin(CanonVocabulary.context(), kyr).bound?.acts ?? [])
      .map(a => a.authored && `${a.authored.file}:${a.authored.line}`);
    read(soon.kyr);
    // The later script let go: some hundreds lowered since, the other kept again among them.
    for (let n = 0; n < 420; n++) {
      SceneMap.keep(`Module let_go_${n} "Let go" { }`, `gone-${n}.scene`, [], '');
      if (n % 100 === 0) { lower([files[1]!]); read(soon.kyr); }
    }
    read(late.kyr);
    lower(files);
    expect(new Set(read(late.kyr))).toEqual(new Set(['late.scene:7']));
  });
  // The same Kyr of a script its author has since written a line into, above the act: said where the act is now.
  it('says the lines of the script as it is now, not as it was when the parse was kept', () => {
    const text = '---\nid: moved\ntitle: Moved\n---\nEVENT rung when done(ring_moved)\n(Assert rung(moved).)\n';
    const at = (script: string) => SceneLowering.lower([{ file: 'moved.scene', text: script }], SceneTexts.phrases(root))
      .modules.map(m => ModuleParser.parseWithin(CanonVocabulary.context(), m.kyr))
      .flatMap(m => m.bound!.acts.map(a => a.authored?.line));
    expect(at(text)).toEqual([5]);
    expect(at(text.replace('EVENT', '// A line written since.\nEVENT'))).toEqual([6]);
  });
  // A module that reads done(<act>) and keeps no receipt of its own has the receipt relation declared for it as its
  // reads are settled: each span kept is of the reference it was written for, and a parse kept is bound as it was made
  // (OR-11010: hollins/bedroom.scene, placed again from the store, said its acts a reference late).
  it('is bound as it was made, at the words that name the act, where it reads one done', () => {
    const kyr = 'Module kept_reads "Kept reads" {\n  Relation rung(entity).\n  Rule rings when done(ring_bell) and '
      + 'rung(party) { Retract rung(party). }\n}\n';
    SceneMap.keep(kyr, 'kept-reads.scene', kyr.split('\n').map((_, i) => ({ line: i + 1, fence: true })), kyr);
    const read = () => ModuleParser.parseWithin(CanonVocabulary.context(), kyr), made = read(), kept = read();
    expect(kept.bound).toEqual(made.bound);
    expect(kept.bound!.acts.map(a => kyr.slice(a.span!.at, a.span!.end))).toEqual(['ring_bell']);
  });
});

import { describe, expect, it } from 'bun:test';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { KeptLowerings, MercyPhrases, ParseCache, SceneLowering, SceneScript, type Module, type ParseStorage }
  from 'kyr-lang';
import { ParseStore } from '../../src/campaign/parse-store';

// A scene's lowering is kept by its words, its phrases and the edition of the language that lowered it (OR-8097: the
// dialect changes what a script lowers to; a lowering kept by an older edition must never be handed back). On disk
// the edition is a hash of the language's sources, the lowering's among them (ParseStore); in the browser, the
// build's stamp (ParseKeep).
const phrases = MercyPhrases.library(readFileSync('data/rules/scene.mercy', 'utf8'), 'scene.mercy');
const texts = [{ file: 'edition.scene', text: '---\nid: edition\n---\nEVENT rung when true\n*A bell.*\n' }];
class Kept implements ParseStorage {
  readonly kept = new Map<string, Module>();
  constructor(public edition: string, public root?: string) {}
  get(key: string) { return this.kept.get(key); }
  set(key: string, module: Module) { this.kept.set(key, module); }
}
describe('a scene\'s lowering, kept', () => {
  it('is lowered afresh by another edition of the language, and kept again for its own', () => {
    const before = ParseCache.store, store = new Kept('a');
    let lowered = 0;
    const lower = () => { lowered++; return SceneLowering.lower(texts, phrases); };
    try {
      ParseCache.store = store;
      KeptLowerings.of(texts, { phrases }, lower);
      KeptLowerings.of(texts, { phrases }, lower);
      expect(lowered).toBe(1);
      store.edition = 'b';
      KeptLowerings.of(texts, { phrases }, lower);
      expect(lowered).toBe(2);
      store.edition = 'a';
      KeptLowerings.of(texts, { phrases }, lower);
      expect(lowered).toBe(2);
    } finally { ParseCache.store = before; }
  });
  it('is kept on disk under an edition that a change to the lowering\'s code changes', () => {
    const root = mkdtempSync(join(tmpdir(), 'kyrie-edition-')), src = join(root, 'packages/kyr-lang/src');
    mkdirSync(src, { recursive: true });
    writeFileSync(join(src, 'Kyr.ohm'), 'Kyr {}');
    writeFileSync(join(src, 'scene-lowering.ts'), 'export const lowered = 1;');
    const first = ParseStore.open(root)!.edition;
    writeFileSync(join(src, 'scene-lowering.ts'), 'export const lowered = 2;');
    expect(ParseStore.open(root)!.edition).not.toBe(first);
    expect(ParseStore.sources).toContain('packages/kyr-lang/src');
  });
  it('is the same edition in every root that holds the same sources, so a seeded store is read (OR-9508)', () => {
    const roots = [0, 1].map(() => mkdtempSync(join(tmpdir(), 'kyrie-edition-')));
    for (const root of roots) {
      mkdirSync(join(root, 'packages/kyr-lang/src'), { recursive: true });
      writeFileSync(join(root, 'packages/kyr-lang/src/Kyr.ohm'), 'Kyr {}');
    }
    expect(ParseStore.open(roots[1])!.edition).toBe(ParseStore.open(roots[0])!.edition);
  });
  // OR-9560: two worktrees of one commit keep a script's read and lowering under one key, each handed its own files.
  it('is kept by each script\'s path within the root, and handed back naming the reader\'s file (OR-9560)', () => {
    const before = ParseCache.store, store = new Kept('a'), text = texts[0]!.text;
    const at = (root: string) => [{ file: `${root}/data/adventures/edition/edition.scene`, text }];
    let lowered = 0;
    try {
      ParseCache.store = store;
      for (const root of ['/var/tmp/one', '/var/tmp/two']) {
        store.root = root;
        const lower = () => { lowered++; return SceneLowering.lower(at(root), phrases); };
        const got = KeptLowerings.of(at(root), { phrases }, lower);
        expect(got.modules.map(m => m.file)).toEqual([at(root)[0]!.file]);
        expect(JSON.stringify(got)).not.toContain(root === '/var/tmp/one' ? '/var/tmp/two' : '/var/tmp/one');
        expect(SceneScript.read(text, at(root)[0]!.file).file).toBe(at(root)[0]!.file);
      }
      expect(lowered).toBe(1);
      expect([...store.kept.keys()].filter(k => k.startsWith('\u0004read:')).length).toBe(1);
    } finally { ParseCache.store = before; }
  });
});

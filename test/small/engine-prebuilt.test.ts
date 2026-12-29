import { describe, expect, it, spyOn } from 'bun:test';
import { isDeepStrictEqual } from 'node:util';
import type { Grammar } from 'ohm-js';
import { Deem } from 'deem';
import { MercyOntologies, ModuleParser, TextHash, type Module, type ParseStorage } from 'kyr-lang';
import fantasy from '../../data/rules/fantasy.kyr' with { type: 'text' };
import conditions from '../../data/catalog/conditions.json';
import stones from '../../data/generation/tables/stones.generated.json';
import { ScriptText } from '../../src/cli/script-text';
import { SiteBuild } from '../../src/cli/site-build';
import { PresentationResources } from '../../src/ports/presentation-resources';
import { AtlasRead } from '../../src/presentation/atlas-read';
import { BuiltAtlas } from '../../web/built-atlas';
import { Creation } from '../../web/engine/creation';
import { ParsePack } from '../../web/engine/parse-pack';
import { randomUUID } from '../../web/node-crypto';

// What the site's build makes ahead for the engine's worker (OR-1138): its script compiled once (the bundle's own
// wrapping taken off inside the page's), the catalog as the worker would compute it, and the parses every world asks,
// asked after the browser's own.
describe('the engine as the site builds it', () => {
  it('takes the bundle\'s own wrapping off, minified or not, and leaves any other script as it is', () => {
    expect(SiteBuild.unwrapped('(()=>{var a=1;f(a)})();\n')).toBe('var a=1;f(a)');
    expect(SiteBuild.unwrapped('(() => {\n  var a = 1;\n})();\n')).toBe('\n  var a = 1;\n');
    expect(SiteBuild.unwrapped('var a=1;(()=>{})();')).toBe('var a=1;(()=>{})();');
    const body = SiteBuild.worker('(()=>{self.ran=(self.ran||0)+1})();');
    expect(body.startsWith('self.kyrieEngine=(function(){self.ran=')).toBe(true);
  });
  it('gives the browser\'s scripts node:crypto as the browser has it, not the bundler\'s stand-in', async () => {
    expect(SiteBuild.browser.map(p => p.name)).toContain('web-crypto');
    expect(randomUUID()).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    const built = await Bun.build({ entrypoints: [`${SiteBuild.root}/test/fixtures/uses-crypto.ts`], target: 'browser',
      plugins: SiteBuild.browser });
    const text = await built.outputs[0]!.text();
    expect(text).not.toContain('browserify');
    expect(text).toContain('randomUUID');
  });
  // OR-13480: each script of the site had made DEEM's grammar of its source as it began, and read the Atlas's text
  // before its first frame: the engine's worker between Play and the first press answered, the page before its title.
  it('gives the browser\'s scripts DEEM\'s grammar made, and none makes it of its source', async () => {
    const built = await Bun.build({ entrypoints: [`${SiteBuild.root}/test/fixtures/uses-deem.ts`], target: 'browser',
      format: 'iife', plugins: SiteBuild.browser });
    const text = await built.outputs[0]!.text(), scope = globalThis as unknown as { deemed?: typeof Deem };
    expect(text).not.toContain('ohm.grammar(source)');
    try {
      (0, eval)(text);
      const { deemed } = scope;
      expect(deemed!.evaluate('2 + 3 * 4')).toBe(Deem.evaluate('2 + 3 * 4'));
      const wrong = (d: unknown) => (d as { grammar: Grammar }).grammar.trace('2 + * 4').toString();
      expect(wrong(deemed!)).toBe(wrong(Deem));
    } finally { delete scope.deemed; }
  });
  it('gives them the Atlas read, the same as they would read it', () => {
    const scope = globalThis as unknown as { KYRIE_ATLAS?: string }, text = PresentationResources.atlas();
    const own = AtlasRead.of(text), kept = (AtlasRead as unknown as { read: Map<string, unknown> }).read;
    const read = spyOn(MercyOntologies, 'read');
    try {
      scope.KYRIE_ATLAS = BuiltAtlas.written(); kept.delete(text);
      BuiltAtlas.given();
      expect(AtlasRead.of(text)).toStrictEqual(own);
      expect(read).not.toHaveBeenCalled();
    } finally { delete scope.KYRIE_ATLAS; kept.set(text, own); read.mockRestore(); }
  });
  // The script is read whole before anything of it is run, and a new life's first press waits on that.
  it('gives them their data as JSON to parse, read as script only where there is little of it', async () => {
    const built = await Bun.build({ entrypoints: [`${SiteBuild.root}/test/fixtures/uses-data.ts`], target: 'browser',
      format: 'iife', plugins: SiteBuild.browser });
    const text = await built.outputs[0]!.text(), scope = globalThis as unknown as { held?: unknown };
    expect(text.split('JSON.parse(')).toHaveLength(2);
    try {
      (0, eval)(text);
      expect(scope.held).toStrictEqual({ conditions, stones });
    } finally { delete scope.held; }
  });
  it('writes the authored files into the engine\'s script as strings, and every letter past ASCII by its number', () => {
    const files = JSON.stringify({ 'a.kyr': 'Place mìr "the mìr’s `end`"\n\\ 𝄞' });
    const script = ScriptText.written('({ files: KYRIE_FILES, mark: /[’–]/.test("–"), named: { mìr: `’` } })', files);
    expect(script).toMatch(/^[\x20-\x7e]+$/);
    expect((0, eval)(script)).toEqual({ files: JSON.parse(files), mark: true, named: { mìr: '’' } });
    expect(() => ScriptText.written('KYRIE_FILES + KYRIE_FILES', files)).toThrow('other than once');
    expect(() => ScriptText.plain('String.raw`\\d’`')).toThrow('String.raw');
  });
  it('carries the catalog as the worker computes it, whole through its writing out', () => {
    const computed = Creation.computed();
    expect(JSON.parse(JSON.stringify(computed))).toEqual(computed);
    expect(Creation.catalog()).toEqual(computed);
  });
  it('keeps a parse whole through its writing out, as the pack carries it', () => {
    const parsed = ModuleParser.parse(fantasy);
    expect(isDeepStrictEqual(JSON.parse(JSON.stringify(parsed)), parsed)).toBe(true);
  });
  it('asks the parses made ahead after the store the browser keeps, and writes only to that one', () => {
    const own = new Map<string, Module>(), written: string[] = [];
    const store: ParseStorage = { get: k => own.get(k), set: (k, m) => { written.push(k); own.set(k, m); } };
    const a = { id: 'a' } as unknown as Module, b = { id: 'b' } as unknown as Module;
    const packed = new ParsePack(store, new Map([[TextHash.of('k1'), a], [TextHash.of('k2'), a]]));
    own.set('k2', b);
    expect(packed.get('k1')).toBe(a);
    expect(packed.get('k2')).toBe(b);
    expect(packed.get('k3')).toBeUndefined();
    packed.set('k3', b);
    expect(written).toEqual(['k3']);
    expect(new ParsePack(undefined, new Map()).get('k1')).toBeUndefined();
  });
});

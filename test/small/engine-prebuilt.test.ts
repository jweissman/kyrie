import { Scenarios } from '../../web/scenarios';
import { describe, expect, it } from 'bun:test';
import { isDeepStrictEqual } from 'node:util';
import { ModuleParser, TextHash, type Module, type ParseStorage } from 'kyr-lang';
import fantasy from '../../data/rules/fantasy.kyr' with { type: 'text' };
import { SiteBuild } from '../../src/cli/site-build';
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
  it('carries the catalog as the worker computes it, whole through its writing out', () => {
    const computed = Creation.computed();
    expect(JSON.parse(JSON.stringify(computed))).toEqual(computed);
    expect(Creation.catalog()).toEqual(computed);
  });
  it('keeps a parse whole through its writing out, as the pack carries it', () => {
    const parsed = ModuleParser.parse(fantasy);
    expect(isDeepStrictEqual(JSON.parse(JSON.stringify(parsed)), parsed)).toBe(true);
  });
  it('opens one bundled adventure at a time, with the same paths and words as the author wrote', async () => {
    const a = 'data/adventures/one/entry.scene', b = 'data/adventures/two/other.kyr';
    const words = '‘À travers le gué.’ 🌘\n'.repeat(50);
    const second = 'data/adventures/one/extra.kyr', rules = 'data/rules/a.kyr';
    const files = SiteBuild.packed({ [a]: words, [second]: 'An afterword.', [b]: words, [rules]: words });
    const keys = Object.keys(files);
    expect(keys.length).toBe(3);
    expect(files[keys.find(key => key.includes(a))!]!.length).toBeLessThan(words.length);
    expect(files[rules]).toBe(words);
    files[keys.find(key => key.includes(b))!] = '!';
    const source = Scenarios.bundled(files);
    expect(source.paths).toEqual([a, second, b, rules]);
    expect(await source.read(second)).toBe('An afterword.');
    expect(await source.read('data/adventures/one/../one/entry.scene')).toBe(words);
    expect(await source.read(a)).toBe(words);
    await expect(source.read(b)).rejects.toThrow();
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

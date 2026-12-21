import { describe, expect, it } from 'bun:test';
import { isDeepStrictEqual } from 'node:util';
import { ParseCache, ModuleParser, TextHash, type Module, type ParseStorage } from 'kyr-lang';
import fantasy from '../../data/rules/fantasy.kyr' with { type: 'text' };
import { SiteBuild } from '../../src/cli/site-build';
import { Creation } from '../../web/engine/creation';
import { ParsePack, SiteParses } from '../../web/engine/parse-pack';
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
  it('leaves the pack on the server for a prepared title and reads it once for a fresh drawing', async () => {
    const was = ParseCache.store, requests: string[] = [];
    const site = { content: 'here', async read(key: string) {
      requests.push(key);
      return JSON.stringify({ [TextHash.of('new rule')]: { id: 'new' } });
    } };
    const ahead = { content: site.content, parses: 'pack', seeds: { s: { setting: 's', starts: ['start'] } } };
    const parses = new SiteParses(site, Promise.resolve(ahead));
    try {
      expect(await parses.drawsAtTitle()).toBe(false);
      expect(await new SiteParses(site, Promise.resolve({ ...ahead, seeds: {} })).drawsAtTitle()).toBe(true);
      expect(requests).toEqual([]);
      await Promise.all([parses.ready(), parses.ready()]);
      expect(requests).toEqual(['pack']);
      expect(ParseCache.store?.get('new rule')?.id).toBe('new');
    } finally { ParseCache.store = was; }
  });
  it('keeps the browser store when the site pack is unreadable', async () => {
    const was = ParseCache.store, site = { content: 'here', async read() { return 'bad JSON'; } };
    const parses = new SiteParses(site, Promise.resolve({ content: site.content, parses: 'pack', seeds: {} }));
    await parses.ready();
    expect(ParseCache.store).toBe(was);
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

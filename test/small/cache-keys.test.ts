import { afterEach, describe, expect, it, spyOn } from 'bun:test';
import { deserialize, serialize } from 'node:v8';
import { Deem } from 'deem';
import { CompiledModules } from '../../src/campaign/compiled-modules';
import { ModuleBundle } from '../../src/campaign/module-bundle';
import { type Cache, Caches, FileValues, KeptParses, ModuleParser, ParseCache, TextHash, VocabularyContext } from 'kyr-lang';

// What the process keeps of what it parsed holds each source once, where it is read, and never again as a key
// (OR-1742: the parses' and the compiled modules' keys had been their texts, 8.6 million characters at an s0 start,
// most of them two bytes wide); and Deem keeps an expression as what evaluating it needs, never its ohm match and the
// matcher's memo table with it (OR-1741: 21.6 MB of an s0 start, 0.4 MB compiled).
type Open = Record<string, unknown>;
type Store = NonNullable<typeof ParseCache.store>;
// A store between processes that copies, as the disk's does (ParseStore: v8's serialization).
const disk = (): Store & { kept: Map<string, Buffer> } => {
  const kept = new Map<string, Buffer>();
  return { kept, copies: true, get: (key: string) => kept.has(key) ? deserialize(kept.get(key)!) : undefined,
    set: (key: string, module: Parameters<Store['set']>[1]) => { kept.set(key, serialize(module)); } };
};
const store = ParseCache.store;
afterEach(() => { ParseCache.store = store; });
describe('the caches of what was parsed', () => {
  it('keep a parse by its text\'s hash, and are kept by how much text', () => {
    ParseCache.store = undefined;
    const context = VocabularyContext.none.fork();
    const text = 'Module cache_keys "Cache keys" { Relation walked(place). '
      + 'Place far_end "the road’s far end" is room outdoors. }';
    const declared = [{ at: 0, field: { field: 'note', value: 'x'.repeat(400) } }] as never;
    const key = KeptParses.key(context, text, declared);
    expect(key).toContain(TextHash.of(text));
    expect(key).not.toContain('far_end');
    expect(key.length).toBeLessThan(120);
    const module = ModuleParser.parseWithin(context, text);
    expect(ParseCache.get(context, KeptParses.key(context, text), text.length)).toEqual(module);
    const parsed = (ParseCache as unknown as Open).parsed as Cache<string, unknown>;
    expect([...parsed.keys()].some(k => k.includes('far_end'))).toBe(false);
    // Weighed by its text's length, as the caches' one budget holds it (OR-7971).
    expect(parsed.stats().bytes).toBeGreaterThanOrEqual(Caches.parse(text.length));
  });
  // What was declared beside a file is kept by as its JSON says it, and read of it only for a parse not yet made; and
  // the parse is given a reader that writes nothing of it as it is kept.
  it('keep a parse by the JSON declared beside it, read once, and give it uncopied', () => {
    ParseCache.store = undefined;
    const context = VocabularyContext.none.fork(), text = 'Module cache_values "Cache values" { Relation walked(place).\n\n}';
    const fact = { initial: { kind: 'assert', call: { kind: 'call', name: 'walked', args: ['here'] } },
      provenance: { generator: 'spec', construct: 'Initially' }, at: 55 };
    const json = JSON.stringify({ file: 'a.kyr', declared: [fact] }), read = spyOn(JSON, 'parse');
    const kept = ModuleParser.keptWithin(context, text, new FileValues(json));
    expect(kept.initial).toContainEqual(fact.initial as never);
    expect(read).toHaveBeenCalledTimes(1);
    expect(ModuleParser.keptWithin(context, text, new FileValues(json))).toBe(kept);
    expect(read).toHaveBeenCalledTimes(1);
    read.mockRestore();
    expect(KeptParses.key(context, text, new FileValues(json))).toBe(KeptParses.key(context, text, [fact] as never));
    expect(new FileValues('{"file":"a.kyr","declared":[]}').key).toBe('');
    expect(ModuleParser.parseWithin(context, text, [fact] as never)).toEqual(kept as never);
    expect(ModuleParser.parseWithin(context, text, [fact] as never)).not.toBe(kept as never);
    // Each parse's values are its own: two texts read with one file's values share none of them.
    const values = new FileValues(json), [a, b] = [`${text} `, `${text}  `].map(t =>
      ModuleParser.keptWithin(context, t, values).initial.at(-1));
    expect(a).toEqual(b!);
    expect(a).not.toBe(b);
  });
  // What a store that copies holds is not kept in the process again: read from it, each reader's is its own (OR-2280,
  // OR-2281: a world's compiled modules and parses had stayed in the heap beside the disk's, 40 MB of an s0 start).
  it('keep nothing in the process that a store that copies holds', () => {
    const kept = disk(); ParseCache.store = kept;
    const context = VocabularyContext.none.fork();
    const text = 'Module cache_copies "Cache copies" { Relation walked(place). '
      + 'Place near_end "the road’s near end" is room outdoors. }';
    const key = KeptParses.key(context, text), module = ModuleParser.parseWithin(context, text);
    expect(kept.kept.has(key)).toBe(true);
    expect((ParseCache as unknown as Open).parsed as Map<string, unknown>).not.toContainKey(key);
    const read = ParseCache.get(context, key, text.length);
    expect(read).toEqual(module);
    expect(read).not.toBe(ParseCache.get(context, key, text.length));
    const compiled = { module: read!, id: 'cache_copies', told: [] };
    CompiledModules.set(context, '\u0004compiled-copies', compiled, []);
    expect((CompiledModules as unknown as Open).kept as Map<string, unknown>).not.toContainKey('\u0004compiled-copies');
    const again = CompiledModules.get(context, '\u0004compiled-copies', true);
    expect(again).toEqual(compiled);
    expect(again).not.toBe(compiled);
  });
  // And the bundle's own, of each file's parse and of the shared rules joined (OR-2283: kept by the texts themselves,
  // the world's rules were held three times over as keys).
  it('keep a file\'s parse and the shared rules joined by their texts\' hashes', () => {
    ParseCache.store = undefined;
    const text = 'Module cache_rules "Cache rules" { Relation tolled(place). '
      + 'Place bell_yard "the bell yard" is room outdoors. }';
    const shared = (ModuleBundle as unknown as { shared: (c: VocabularyContext, f: unknown[]) => unknown }).shared;
    shared.call(ModuleBundle, VocabularyContext.none.fork(), [{ path: 'cache-rules.kyr', text }]);
    for (const name of ['parses', 'rulesets']) {
      const keys = [...((ModuleBundle as unknown as Open)[name] as Map<string, unknown>).keys()];
      expect(keys.some(k => k.includes(TextHash.of(text)))).toBe(true);
      expect(keys.some(k => k.includes('bell_yard'))).toBe(false);
    }
  });
  // Weighed by its text's length, whatever was declared beside it: weighed by the end of its key, a country's files
  // had each been let go as soon as they were kept, and parsed three times over (OR-7850).
  it('weigh a file\'s parse by its text, with values beside it or none', () => {
    ParseCache.store = undefined;
    const parses = (ModuleBundle as unknown as Open).parses as Cache<string, unknown>, context = VocabularyContext.none;
    // Emptied first: with the budget spent by the specs before it, what is added lets something older go.
    parses.clear();
    const weighed = (text: string, json?: string) => {
      const was = parses.bytes;
      ModuleBundle.parsed(context.fork(), { path: 'a.kyr', text }, json ? new FileValues(json) : undefined);
      return parses.bytes - was;
    };
    const text = 'Module cache_weight "Cache weight" { Relation weighed(place). }';
    expect(weighed(text)).toBe(Caches.parse(text.length));
    expect(weighed(`${text}\n`, JSON.stringify({ file: 'a.kyr', declared: [{ initial: { kind: 'assert',
      call: { kind: 'call', name: 'weighed', args: ['here'] } }, provenance: { generator: 'spec',
      construct: 'Initially' }, at: 0 }] }))).toBe(Caches.parse(text.length + 1));
  });
  it('keep a compiled module by its texts\' hashes', () => {
    const texts = ['Module a "A" { Relation one(place). }', 'Module a "A" { Relation two(place). }'];
    const key = CompiledModules.key(VocabularyContext.none, 'edition', texts);
    expect(key).not.toContain('Relation');
    expect(key).toContain(texts.map(t => TextHash.of(t)).join('\u0001'));
    expect(CompiledModules.key(VocabularyContext.none, 'edition', [texts[1]!, texts[0]!])).not.toBe(key);
  });
  it('keep a Deem expression compiled, no match or memo table with it', () => {
    const deem = new Deem({ seed: 'cache-keys' });
    expect(deem.evaluate('1 + 2 * 3')).toBe(7);
    const compiled = (Deem as unknown as Open).compiled as Map<string, Open>;
    const kept = compiled.get('1 + 2 * 3')!;
    expect(Object.keys(kept).sort()).toEqual(['evaluate', 'tree']);
    expect(JSON.stringify(kept.tree)).not.toContain('memoTable');
    expect(((Deem as unknown as Open).interpreted as Map<string, unknown>).has('1 + 2 * 3')).toBe(false);
  });
});

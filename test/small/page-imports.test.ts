import { describe, expect, it, spyOn } from 'bun:test';
import { resolve } from 'node:path';
import { Grammars } from 'kyr-lang';
import * as ohm from 'ohm-js';
import seen from '../../data/paintings/seen.json';
import { ImportGraph } from '../../scripts/import-graph';
import { ScriptText } from '../../src/cli/script-text';
import type { Message } from '../../src/creation/protocol';
import { PageRules } from '../../web/page-rules';
import { EngineClient } from '../../web/reader/engine-client';

const made = (ohm as unknown as { makeRecipe(recipe: unknown): ohm.Grammar }).makeRecipe;

// What the page's own script brings in as it loads (OR-14085): what its title draws with. The rules it asks in play
// come after, their tables in a script of their own (web/page-rules.ts). One import of the canon, or of a country's
// tables, from anything the page draws with had brought the whole of them back, six megabytes read before the title
// could be drawn: so the page is held by what it may import, and by its bytes besides (test/frame-browser: what the
// page and its engine weigh).
describe("the page's script", () => {
  const files = [...ImportGraph.brought('web/reader/reader-main.tsx')];
  // The setting's parts that only show (each reads no other file of the canon or the world), and nothing beside them.
  const shows = ['src/canon/creature-concepts.ts', 'src/canon/setting-shown.ts', 'src/world/life-offers.ts',
    'web/engine/first-kept.ts', 'web/engine/site-snapshots.ts'];
  it('brings in nothing of the canon, of the world\'s making or of the engine, and never Kyrie whole', () => {
    expect(files.length).toBeGreaterThan(500);
    const engines = /^(?:src\/(?:Kyrie\.ts|canon\/|world\/|cli\/|boot\/)|web\/engine\/)/;
    expect(files.filter(f => engines.test(f)).sort()).toEqual(shows);
  });
  // The record of the paintings holds more of each than play reads, and is in the page's script and the engine's.
  it('holds of a painting\'s record what play reads of it, and no more', async () => {
    const built = await Bun.build({ entrypoints: [resolve(import.meta.dir, '../../data/paintings/seen.json')],
      format: 'esm', plugins: [{ name: 'data-parsed', setup: ScriptText.parsed }] });
    const script = await built.outputs[0]!.text();
    const held = (0, eval)(script.slice(script.indexOf('JSON.parse('), script.lastIndexOf(')') + 1)) as {
      paintings: Record<string, object> };
    expect(Object.keys(held)).toEqual(['paintings']);
    expect(Object.keys(held.paintings)).toEqual(Object.keys(seen.paintings));
    for (const [id, look] of Object.entries(seen.paintings as Record<string, Record<string, unknown>>)) {
      const read = ScriptText.looked.filter(k => k in look).map(k => [k, look[k]]);
      expect(held.paintings[id]).toEqual(Object.fromEntries(read));
    }
  });
  // The paintings, the voices, the sky, the buildings and the Atlas are what is shown; of the rest, these and no other.
  it('holds no table of the engine but the few it draws from', () => {
    const shown = /^data\/(?:paintings|voice|imbar|structures|editorial)\/|^data\/rules\/atlas\.mercy$/;
    const held = new Set(files.flatMap(f => ImportGraph.data(f)).filter(d => d.startsWith('data/') && !shown.test(d)));
    expect([...held].sort()).toEqual(['data/arcana/faces.json', 'data/catalog/backgrounds.json',
      'data/catalog/items/arcana.json', 'data/catalog/vocabulary.json', 'data/generation/scenes/folk.json',
      'data/generation/scenes/occupations.json', 'data/generation/scenes/tracts.json',
      'data/generation/town/quarters.json', 'data/origins/making.json']);
    // Each is in the page's script itself: one that waited for the tables' would leave the page with no title.
    expect([...held].filter(d => !ScriptText.shown.some(s => s.test(d)))).toEqual([]);
  });
  // An ability's effect is written in Kyr, and a row that says one had asked for a grammar the page was without: every
  // campaign of its own had stood at its title (OR-14085).
  it('reads a grammar from the tables, as it is first asked for', async () => {
    const said = ScriptText.recipe(resolve('packages/kyr-lang/src/KyrEffect.recipe.json')), scope = globalThis as { kyrieTables?: unknown };
    const recipe = new Function(said.replace('export default', 'return')) as () => unknown;
    (new Function((await ScriptText.tables(said)).replace('self.', 'globalThis.')) as () => void)();
    try { expect(made(recipe()).name).toBe(Grammars.effect.name); } finally { delete scope.kyrieTables; }
  });
  // Its rows ask the rules in play, so a world told before their tables were read would be drawn on none.
  it('is told nothing of a world until the rules are read, and what its title asks at once', async () => {
    const told: string[] = [], quiet = () => undefined;
    const worker = { postMessage: quiet, terminate: quiet } as unknown as Worker;
    let read = () => { /* until it is waited for */ };
    const rules = new Promise<void>(done => { read = done; });
    const asked = spyOn(PageRules, 'ready').mockReturnValue(rules), was = EngineClient.before;
    EngineClient.before = PageRules.before;
    const engine = new EngineClient(m => { told.push(m.kind); }, worker);
    const answer = (id: number) => { worker.onmessage!({ data: { kind: 'reply', id, value: 1 } } as MessageEvent<Message>); };
    try {
      void engine.request({ kind: 'seed' }).then(() => told.push('seed'));
      const world = engine.request({ kind: 'creation' }).then(() => told.push('creation'));
      answer(1); answer(2); worker.onmessage!({ data: { kind: 'frame' } } as MessageEvent<Message>);
      await Bun.sleep(1);
      expect(told).toEqual(['seed']);
      read(); await world; await Bun.sleep(2);
      expect(told).toEqual(['seed', 'creation', 'frame']);
    } finally { engine.terminate(); EngineClient.before = was; asked.mockRestore(); }
  });
});

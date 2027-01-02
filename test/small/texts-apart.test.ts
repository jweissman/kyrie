import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import fantasy from '../../data/rules/fantasy.kyr' with { type: 'text' };
import { AssetCatalog } from '../../src/cli/asset-catalog';
import { ScriptText } from '../../src/cli/script-text';
import { SiteBuild } from '../../src/cli/site-build';
import type { PlaySession } from '../../src/session/play-session';
import { AuthoredTexts } from '../../web/engine/authored-texts';
import { Creation } from '../../web/engine/creation';
import { EngineTakeUp } from '../../web/engine/engine-take-up';
import { ParsePack } from '../../web/engine/parse-pack';
import { Scenarios } from '../../web/scenarios';

// The authored files' texts are a script of their own beside the engine's (OR-13481): the engine's is built without
// them, and whoever asks for one before they are in waits for them, never told that there is none.
const { again } = AuthoredTexts, { texts } = Scenarios;
beforeEach(() => { AuthoredTexts.again = 1; });
afterEach(() => { AuthoredTexts.again = again; Scenarios.texts = texts; });
// Texts not yet in, the fetches of them counted, each answered by the next of these.
const apart = (...answers: (() => Promise<string>)[]) => {
  const asked: number[] = [];
  return { asked, texts: new AuthoredTexts(undefined, () => {
    asked.push(asked.length);
    return (answers[asked.length - 1] ?? (() => new Promise<string>(() => undefined)))();
  }) };
};
const script = (files: Record<string, string>) => () =>
  Promise.resolve(AuthoredTexts.script(AssetCatalog.packed(files)));

describe('the authored files\' texts, apart from the engine\'s script', () => {
  it('are no part of what the engine is built of', async () => {
    const built = await Bun.build({ entrypoints: [`${SiteBuild.root}/test/fixtures/uses-texts.ts`], target: 'browser',
      format: 'iife', plugins: SiteBuild.engines });
    const engine = await built.outputs[0]!.text(), line = fantasy.split('\n')[0]!;
    expect([line.length > 20, engine.includes(line), engine.length < 100_000]).toEqual([true, false, true]);
    const scope = globalThis as unknown as { given?: AuthoredTexts; kyrieTexts?: object };
    try {
      (0, eval)(engine);
      expect(scope.given!.held).toBe(false);
      // Begun by a page opened from its file, which read them in beside it.
      (0, eval)(ScriptText.plain(AuthoredTexts.script(AssetCatalog.packed({ 'data/a.kyr': 'Mìr’s' }))));
      (0, eval)(engine);
      expect(scope.given!.held).toBe(true);
      expect(await scope.given!.read('data/a.kyr')).toBe('Mìr’s');
    } finally { delete scope.given; delete scope.kyrieTexts; }
  });
  it('are fetched once, when first asked for, and waited for by all who ask', async () => {
    const { asked, texts: t } = apart(script({ 'data/a.kyr': 'A', 'data/b.kyr': 'B' }));
    expect([t.held, asked.length]).toEqual([false, 0]);
    expect(await Promise.all([t.read('data/a.kyr'), t.read('data/x/../b.kyr')])).toEqual(['A', 'B']);
    expect([t.held, asked.length]).toEqual([true, 1]);
    // Now, and only now, can one be said not to be there.
    expect(t.read('data/c.kyr')).rejects.toThrow('Missing bundled file');
  });
  it('are fetched again where a fetch failed or brought something else, and no reading fails by it', async () => {
    const { asked, texts: t } = apart(() => Promise.reject(new Error('404')),
      () => Promise.resolve('<!doctype html>'), async () => (await script({ 'data/a.kyr': 'A' })()).slice(0, -4),
      script({ 'data/a.kyr': 'A' }));
    expect(await t.read('data/a.kyr')).toBe('A');
    expect(asked).toHaveLength(4);
  });
  it('are asked for with the parses, where a world is to be drawn, and by a campaign opened by its name', async () => {
    const drawn = apart();
    Scenarios.texts = drawn.texts;
    void ParsePack.fetch();
    expect(drawn.asked).toHaveLength(1);
    const named = apart(script({ 'data/fair.json': JSON.stringify({ name: 'The Fair' }) }));
    Scenarios.texts = named.texts;
    expect((await new Creation().setting('data/fair.json')).title).toBe('The Fair');
    expect(new Creation().setting('data/none.json')).rejects.toThrow('no campaign called');
  });
  it('are not asked for by what is taken up while the player reads, which is left until they are in', async () => {
    const { asked, texts: t } = apart(script({}));
    Scenarios.texts = t;
    let begun = 0;
    const session = { holding: () => true, charging: () => () => undefined, first: () => () => false,
      soon: () => { begun++; return Promise.reject(new Error('given up')); } } as unknown as PlaySession;
    const up = new EngineTakeUp(() => ({ toward: [] }), () => undefined);
    await up.first(session); up.prepare(undefined, session, []);
    expect([begun, asked.length]).toEqual([0, 0]);
    await t.ready();
    await up.first(session);
    expect(begun).toBe(1);
  });
});

describe('a file\'s own word of what it is for', () => {
  it('is left out of the script, and nothing else is', () => {
    expect(ScriptText.unsaid({ about: 'What this file is for.', rows: [{ about: 'a thing' }] }))
      .toEqual({ rows: [{ about: 'a thing' }] });
    for (const kept of [{ about: ['a', 'b'] }, [{ about: 'one' }], 'a text', 3]) {
      expect(ScriptText.unsaid(kept)).toEqual(kept);
    }
  });
});

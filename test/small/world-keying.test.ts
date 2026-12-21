import { afterAll, afterEach, beforeAll, describe, expect, it, mock, spyOn } from 'bun:test';
import { Tiny } from '../support/tiny';
import { EngineHost } from '../../web/engine/engine-host';
import { KeptGame } from '../../web/engine/kept-game';
import { WorldKeying } from '../../web/engine/world-keying';
import { SaveCodec } from '../../web/engine/save-codec';
import { PlayerFrame } from '../../src/presentation/player-frame';
import type { Frame, Message } from '../../src/creation/protocol';
import type { PlaySession } from '../../src/session/play-session';

// A world new to keep is keyed a part at a time (OR-5001;
// doc/architecture/perf/browser-settle-1201.md): a new life's world, sixteen
// megabytes of text written and keyed whole as its first frame went to the page, had held the first act pressed then
// for 30–180 ms in the browser. Written a slice at a time, with a turn of the loop between, its text and key are what
// KeptGame.keyed makes of it whole, and an act pressed meanwhile is answered before it is done.
class Keying {
  static readonly kyr = `
      Place lane "the lane" is room at 0, 0 outdoors.
      Place hall "the hall" is room at 1, 0.
      Passage door "the door" is door between lane and hall taking 2 minutes.
      Company party "You" of 1 at lane.
      Person pip "Pip" at lane { Peaceable. }`;
  // A world as a drawn country makes one, in small: many entities and facts, a part nested three deep.
  static world(n: number) {
    return { module: { name: 'x', entities: Array.from({ length: n }, (_, i) => ({ id: `e${i}`, name: `thing ${i}`,
      space: { parent: `p${i % 7}`, at: [i, i * 2] }, gone: undefined })), rules: [], semantic: undefined,
    initial: { relations: Array.from({ length: n }, (_, i) => ({ name: 'at', args: [`e${i}`, 'lane'] })) } },
    definition: { actors: [{ id: 'party', members: ['m'] }] },
    base: Array.from({ length: n * 2 }, (_, i) => ({ name: 'seen', args: [`e${i}`], at: undefined })) };
  }
}
describe('a world new to keep, keyed a part at a time', () => {
  // This proves keeping, which a spec worker otherwise skips (EngineHost.keeps; OR-7963).
  beforeAll(() => { EngineHost.keeps = true; });
  afterAll(() => { EngineHost.keeps = false; });
  const slice = WorldKeying.slice;
  afterEach(() => { WorldKeying.slice = slice; mock.restore(); });
  it('is written as JSON.stringify writes it, whatever its parts hold', async () => {
    const odd = { a: 1, b: undefined, c: () => 1, d: [1, undefined, () => 2, { e: undefined, f: 'g' }],
      h: { toJSON: () => 'h' }, i: new Date(0), j: null, k: { l: { m: { n: [undefined] } } }, '2': 'two' };
    expect(await WorldKeying.written(odd)).toBe(JSON.stringify(odd));
    WorldKeying.slice = 4096;
    const world = Keying.world(3000);
    let turns = 0;
    const text = await WorldKeying.written(world, () => { turns++; return Promise.resolve(); });
    expect(text).toBe(JSON.stringify(world));
    expect(turns).toBeGreaterThan(5);
  });
  it('writes no more than a slice and a run of facts between two turns of the loop', async () => {
    WorldKeying.slice = 64 * 1024;
    const world = Keying.world(20000);
    let turns = 0;
    const text = await WorldKeying.written(world, () => {
      turns++; return new Promise(resolve => { setTimeout(resolve, 0); });
    });
    expect(text.length).toBeGreaterThan(2_000_000);
    // Each stretch is a slice's writing, counted, not timed (a stretch's time against the whole's read one collection
    // as a slice too long, settle-1201's gate): as many turns as slices, within twice, so none is much more than one.
    const slices = text.length / (64 * 1024);
    expect(turns).toBeGreaterThan(slices / 2);
    expect(turns).toBeLessThan(slices * 2 + 2);
  });
  it('keys a played world as KeptGame.keyed does whole', async () => {
    const t = await Tiny.start(Keying.kyr, { horizon: [] }), checkpoint = t.session.checkpoint(true);
    WorldKeying.slice = 512;
    let turns = 0;
    const keyed = await WorldKeying.of(checkpoint, () => { turns++; return Promise.resolve(); });
    const whole = KeptGame.keyed(checkpoint);
    expect(turns).toBeGreaterThan(4);
    expect({ key: keyed.key, text: keyed.text, shape: keyed.shape }).toEqual({ key: whole.key, text: whole.text,
      shape: whole.shape });
    expect(await WorldKeying.key(whole.text)).toBe(KeptGame.key(whole.text));
  });
  // As a Chromium worker's stack takes it (OR-5351): a spread of over 32,768 arguments throws, as 65,536 did there.
  // The base64 of a packed world had spread 98,304 bytes at once: every keep of a world threw, the page was told its
  // game went unkept, and on a phone the act tapped after it was never taken.
  it('answers an act pressed while it is keyed before the world is kept, and keeps the game as it then stands',
    async () => {
      const fromCharCode = String.fromCharCode.bind(String);
      spyOn(String, 'fromCharCode').mockImplementation((...codes: number[]) => {
        if (codes.length > SaveCodec.spread) { throw new RangeError('Maximum call stack size exceeded'); }
        return fromCharCode(...codes);
      });
      const t = await Tiny.start(Keying.kyr, { horizon: [] }), saved: Extract<Message, { kind: 'saved' }>[] = [];
      const unkept: Message[] = [];
      const host = new EngineHost(m => {
        if (m.kind === 'saved') { saved.push(m); } else if (m.kind === 'unkept') { unkept.push(m); }
      });
      (host as unknown as { session: PlaySession }).session = t.session;
      // A world whose packing is more than one run of bytes, as every drawn country's is: text that does not compress.
      let seed = 7;
      (t.campaign.module as unknown as Record<string, unknown>).lore = Array.from({ length: 20000 }, () => {
        seed = (seed * 48271) % 2147483647; return seed.toString(36);
      });
      WorldKeying.slice = 4096;
      const row = (name: RegExp) => PlayerFrame.of(t.campaign).rows.find(r => name.test(r.choice.name))!.choice.id;
      await host.handle({ kind: 'perform', command: row(/hall/i) });
      // The keep begun after the first act's frame, a turn on and keying: the second act is pressed then.
      await new Promise(r => setTimeout(r, 0)); await new Promise(r => setTimeout(r, 0));
      expect(saved).toHaveLength(0);
      const second = await host.handle({ kind: 'perform', command: row(/lane/i) }) as Frame;
      expect(second.screen.place.id).toMatch(/lane$/);
      expect(saved).toHaveLength(0);
      for (let i = 0; i < 400 && !saved.length && !unkept.length; i++) { await new Promise(r => setTimeout(r, 0)); }
      for (let i = 0; i < 20; i++) { await new Promise(r => setTimeout(r, 0)); }
      // Kept once, with its world, as the game stands after both acts; never said unkept.
      expect(unkept).toEqual([]);
      expect(saved).toHaveLength(1);
      expect(saved[0]!.world!.text.length).toBeGreaterThan(SaveCodec.run * 4 / 3);
      // The world as it stood when the keying began, and the state as it differs from it now: opened, the game now.
      const { parsed, part } = await KeptGame.opened(saved[0]!.save, saved[0]!.world!.text);
      expect(KeptGame.join(parsed, part).checkpoint.save.state.world)
        .toEqual(t.session.checkpoint(true).save.state.world);
      expect(t.session.keeping(undefined)).toBeUndefined();
    });
  // Keeps under way at once each packed the same world again (13 December: a new life's world, sixteen megabytes,
  // packed three times over its first acts, a second and more of the worker's each): packed once for all of them,
  // and a packing that failed packed again by the keep tried after it.
  it('packs a world once for every keep that sends it, and again after a packing that failed', async () => {
    let packs = 0, fail = true;
    spyOn(SaveCodec, 'pack').mockImplementation((text: string) => {
      packs++;
      return fail ? Promise.reject(new Error('full')) : Promise.resolve(`gz1:${text.length}`);
    });
    const world = { key: 'k', part: [], index: 0, shape: 0, kept: false, text: 'x'.repeat(10) } as never;
    await expect(WorldKeying.packed(world)).rejects.toThrow('full');
    fail = false;
    const [a, b] = await Promise.all([WorldKeying.packed(world), WorldKeying.packed(world)]);
    expect([a, b, packs]).toEqual(['gz1:10', 'gz1:10', 2]);
  });
});

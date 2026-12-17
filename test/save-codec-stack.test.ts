import { describe, expect, it } from 'bun:test';

// A game kept in a stack the size of an iPad's engine worker (OR-9662; the owner's iPad hang, OR-9660): Safari's
// worker runs on a 512 KB thread (WebKit's WorkerThread, the platform's default), less JavaScriptCore's 128 KB reserve.
// The save codec had spread 32,768 bytes as String.fromCharCode's arguments at every keep of a world: in JSC that
// overflows at 384 KB (scripts/stack-rehearsal: every keep of s0 unkept, said to the page, never thrown), and passed
// at 448. Packed here at 384 KB, a world's worth of bytes (some 770 KB packed).
class Packed {
  static readonly stack = '384000';
  static readonly script = `
    import { SaveCodec } from './web/engine/save-codec';
    const text = Array.from({ length: 200000 }, (_, i) => 'word' + (i * 7919 % 100003)).join(' ');
    const packed = await SaveCodec.pack(text);
    console.log(JSON.stringify({ packed: packed.length, again: (await SaveCodec.unpack(packed)) === text }));
    process.exit(0);`;
}
describe('a game kept in a stack the size of an iPad engine worker\'s', () => {
  it('is packed and read back whole', () => {
    const run = Bun.spawnSync(['bun', '-e', Packed.script], { cwd: `${import.meta.dir}/..`,
      env: { ...process.env, BUN_JSC_maxPerThreadStackUsage: Packed.stack } });
    const said = run.stdout.toString().trim().split('\n').at(-1) ?? '', err = run.stderr.toString();
    expect([run.exitCode, err.match(/RangeError[^\n]*/)?.[0]]).toEqual([0, undefined]);
    expect(JSON.parse(said)).toMatchObject({ again: true });
    expect((JSON.parse(said) as { packed: number }).packed).toBeGreaterThan(98304);
  }, 30000);
});

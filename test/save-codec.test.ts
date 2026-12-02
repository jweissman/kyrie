import { afterEach, describe, expect, it, mock, spyOn } from 'bun:test';
import { SaveCodec } from '../web/engine/save-codec';

// A game kept in the browser is packed (gzip, then base64) so that a world of several regions fits the browser's
// storage; a plain save file opens as it is.
describe('a kept game', () => {
  afterEach(() => { mock.restore(); });
  it('packs small and opens to the same text', async () => {
    const text = JSON.stringify({ checkpoint: { save: { module: { entities: Array.from({ length: 4000 }, (_, i) =>
      ({ id: `region__s${i % 7}_green_${i}`, name: 'the green of Murkstede' })) } } } });
    const packed = await SaveCodec.pack(text);
    expect(packed.startsWith(SaveCodec.mark)).toBe(true);
    expect(packed.length).toBeLessThan(text.length / 5);
    expect(await SaveCodec.unpack(packed)).toBe(text);
  });
  it('writes its base64 a run at a time, a turn of the loop between, as the whole would be written', async () => {
    const bytes = Uint8Array.from({ length: SaveCodec.run * 9 + 7 }, (_, i) => (i * 7919) % 256);
    let turns = 0;
    const written = await SaveCodec.base64(bytes, () => { turns++; return Promise.resolve(); });
    expect(written).toBe(Buffer.from(bytes).toString('base64'));
    expect(turns).toBe(4);
  });
  // A Chromium worker's stack takes a spread of 32,768 arguments, not 65,536 (OR-5351): every run is spread within it.
  it('spreads no more bytes at once than a worker\'s stack takes', async () => {
    const fromCharCode = String.fromCharCode.bind(String);
    spyOn(String, 'fromCharCode').mockImplementation((...codes: number[]) => {
      if (codes.length > 0x8000) { throw new RangeError('Maximum call stack size exceeded'); }
      return fromCharCode(...codes);
    });
    const bytes = Uint8Array.from({ length: SaveCodec.run * 3 + 11 }, (_, i) => (i * 104729) % 256);
    expect(await SaveCodec.base64(bytes, () => Promise.resolve())).toBe(Buffer.from(bytes).toString('base64'));
  });
  // A world's text read into the compression a slice at a time, a turn between (OR-127), its bytes the whole's UTF-8:
  // a pair of surrogates is never split at a slice's end.
  it('reads a long text in a slice at a time, a turn of the loop before each, as the whole would be read', async () => {
    const text = `${'x'.repeat(SaveCodec.chars - 1)}\u{1F409}${'é'.repeat(SaveCodec.chars * 2)}ok`;
    let turns = 0;
    const read = await new Response(SaveCodec.read(text, () => { turns++; return Promise.resolve(); })).arrayBuffer();
    expect(Buffer.from(read).equals(Buffer.from(text, 'utf8'))).toBe(true);
    expect(turns).toBe(Math.ceil(text.length / SaveCodec.chars));
    expect(await SaveCodec.unpack(await SaveCodec.pack(text))).toBe(text);
  });
  it('reads a short text in at once, with no turn', async () => {
    let turns = 0;
    const read = await new Response(SaveCodec.read('{"a":1}', () => { turns++; return Promise.resolve(); })).text();
    expect([read, turns]).toEqual(['{"a":1}', 0]);
  });
  it('opens a plain save as it is', async () => {
    expect(await SaveCodec.unpack('{"checkpoint":{}}')).toBe('{"checkpoint":{}}');
  });
});

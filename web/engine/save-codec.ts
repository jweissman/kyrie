// A game kept in the browser, packed small: gzip, then base64, marked so a packed save can be told from a plain one
// (a save file taken elsewhere is plain JSON, and opens all the same). Where the browser cannot compress, it is kept
// plain.
export class SaveCodec {
  static readonly mark = 'gz1:';
  static async pack(text: string): Promise<string> {
    if (typeof CompressionStream === 'undefined') { return text; }
    const stream = this.read(text).pipeThrough(new CompressionStream('gzip'));
    return this.mark + await this.base64(new Uint8Array(await new Response(stream).arrayBuffer()));
  }
  // The text read into the compression a slice at a time, each in a turn of the loop of its own where there is more
  // than one (OR-127): a new life's world, sixteen megabytes of text, had been read in at once (a Blob of it), one
  // block of 70–80 ms in the worker after a new life's first act, and the next act pressed waited behind it. A slice
  // ends short of a pair of surrogates rather than between them, so the bytes are the whole text's UTF-8.
  static read(text: string, turn = SaveCodec.turn): ReadableStream<BufferSource> {
    const reading = { text, at: 0, many: text.length > this.chars, turn, encoder: new TextEncoder() };
    return new ReadableStream<BufferSource>({ pull: SaveCodec.slice.bind(SaveCodec, reading) });
  }
  private static async slice(r: { text: string; at: number; many: boolean; turn: () => Promise<void>;
    encoder: TextEncoder }, into: ReadableStreamDefaultController<BufferSource>): Promise<void> {
    if (r.at >= r.text.length) { into.close(); return; }
    if (r.many) { await r.turn(); }
    let end = Math.min(r.text.length, r.at + this.chars);
    if (end < r.text.length && /[\uD800-\uDBFF]/.test(r.text[end - 1]!)) { end--; }
    into.enqueue(r.encoder.encode(r.text.slice(r.at, end))); r.at = end;
  }
  // How many characters a slice of the text read in is: a few milliseconds of encoding.
  static readonly chars = 1 << 18;
  static async unpack(text: string): Promise<string> {
    if (!text.startsWith(this.mark)) { return text; }
    const stream = new Blob([this.bytes(text.slice(this.mark.length))]).stream()
      .pipeThrough(new DecompressionStream('gzip'));
    return new Response(stream).text();
  }
  // Written a run of bytes at a time, a turn of the loop between every few (OR-5001: a new life's world, 1.7 MB packed,
  // had been one block of 54 ms in the worker as its first act was pressed). A run's length is a multiple of three, so
  // the runs' base64 joined is the whole's. A run's characters are made a spread of at most `spread` bytes at a time:
  // a worker's stack in Chromium takes no more (65,536 bytes spread was "Maximum call stack size exceeded"; a run of
  // 98,304 at once had thrown at every keep of a world, and the page was told its game went unkept: OR-5351). And
  // a quarter of that since OR-9662: an iPad's worker has a 512 KB stack (WebKit's worker thread, the platform's
  // default), in which JavaScriptCore (Bun's, scripts/stack-rehearsal) spread 32,768 bytes only under 500 frames and
  // at most 45,056 with none; 8,192 leaves the keep a stack of its own.
  static readonly spread = 0x2000;
  static readonly run = 3 * SaveCodec.spread;
  static async base64(bytes: Uint8Array, turn = SaveCodec.turn): Promise<string> {
    const parts: string[] = [];
    for (let i = 0; i < bytes.length; i += this.run) {
      let text = '';
      for (let at = i; at < Math.min(bytes.length, i + this.run); at += this.spread) {
        text += String.fromCharCode(...bytes.subarray(at, Math.min(at + this.spread, i + this.run)));
      }
      parts.push(btoa(text));
      if (parts.length % 2 === 0 && i + this.run < bytes.length) { await turn(); }
    }
    return parts.join('');
  }
  static turn(this: void): Promise<void> { return new Promise(resolve => { setTimeout(Object.assign(resolve, { timerSite: 'save-codec-57' }), 0); }); }
  private static bytes(base64: string): Uint8Array<ArrayBuffer> {
    const text = atob(base64), bytes = new Uint8Array(text.length);
    for (let i = 0; i < text.length; i++) { bytes[i] = text.charCodeAt(i); }
    return bytes;
  }
}

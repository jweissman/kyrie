// A game kept in the browser, packed small: gzip, then base64, marked so a packed save can be told from a plain one
// (a save file taken elsewhere is plain JSON, and opens all the same). Where the browser cannot compress, it is kept
// plain.
export class SaveCodec {
  static readonly mark = 'gz1:';
  static async pack(text: string): Promise<string> {
    if (typeof CompressionStream === 'undefined') { return text; }
    // A world's text is read into the stream in a turn of its own, not after what asked for it (see base64).
    if (text.length > this.run * 8) { await this.turn(); }
    const stream = new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'));
    return this.mark + await this.base64(new Uint8Array(await new Response(stream).arrayBuffer()));
  }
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
  // 98,304 at once had thrown at every keep of a world, and the page was told its game went unkept: OR-5351).
  static readonly spread = 0x8000;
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
  static turn(this: void): Promise<void> { return new Promise(resolve => { setTimeout(resolve, 0); }); }
  private static bytes(base64: string): Uint8Array<ArrayBuffer> {
    const text = atob(base64), bytes = new Uint8Array(text.length);
    for (let i = 0; i < text.length; i++) { bytes[i] = text.charCodeAt(i); }
    return bytes;
  }
}

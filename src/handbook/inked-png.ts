import { crc32, deflateSync, inflateSync } from 'node:zlib';

// A drawing put in one ink by the build (OR-12419): every pixel the ink, its alpha the drawing's, so that a page lays
// it on the paper as it is, with no filter over each. It reads the pictures the runtime's own tool writes (eight bits a
// channel, red, green, blue and alpha, in one pass) and no others.
export class InkedPng {
  private static readonly signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  static of(png: Uint8Array, ink: string): Uint8Array<ArrayBuffer> {
    const { width, height, data } = this.read(Buffer.from(png)), row = width * 4 + 1;
    const pixels = this.unfiltered(inflateSync(data), width * 4, height), out = Buffer.alloc(row * height);
    const [r, g, b] = [1, 3, 5].map(i => parseInt(ink.slice(i, i + 2), 16)) as [number, number, number];
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) { out.set([r, g, b, pixels[(y * width + x) * 4 + 3]!], y * row + 1 + x * 4); }
    }
    const head = Buffer.alloc(13);
    head.writeUInt32BE(width, 0); head.writeUInt32BE(height, 4); head.set([8, 6], 8);
    return new Uint8Array(Buffer.concat([this.signature, this.chunk('IHDR', head), this.chunk('IDAT', deflateSync(out)),
      this.chunk('IEND', Buffer.alloc(0))]));
  }
  private static chunk(type: string, data: Buffer): Buffer {
    const body = Buffer.concat([Buffer.from(type, 'latin1'), data]), length = Buffer.alloc(4), sum = Buffer.alloc(4);
    length.writeUInt32BE(data.length); sum.writeUInt32BE(crc32(body));
    return Buffer.concat([length, body, sum]);
  }
  private static read(png: Buffer): { width: number; height: number; data: Buffer } {
    const parts: Buffer[] = [];
    for (let at = 8; at < png.length;) {
      const length = png.readUInt32BE(at);
      if (png.toString('latin1', at + 4, at + 8) === 'IDAT') { parts.push(png.subarray(at + 8, at + 8 + length)); }
      at += length + 12;
    }
    if (png[24] !== 8 || png[25] !== 6 || png[28] !== 0) { throw new Error('a picture of another kind than the build inks'); }
    return { width: png.readUInt32BE(16), height: png.readUInt32BE(20), data: Buffer.concat(parts) };
  }
  // Each row as it was before its filter: a byte told by its difference from those left of it, above it, or both.
  private static unfiltered(raw: Buffer, wide: number, height: number): Buffer {
    const out = Buffer.alloc(wide * height);
    for (let y = 0; y < height; y++) {
      const kind = raw[y * (wide + 1)]!;
      for (let x = 0; x < wide; x++) {
        const left = x < 4 ? 0 : out[y * wide + x - 4]!, up = y ? out[(y - 1) * wide + x]! : 0;
        const corner = x < 4 || !y ? 0 : out[(y - 1) * wide + x - 4]!;
        out[y * wide + x] = raw[y * (wide + 1) + 1 + x]! + this.told(kind, left, up, corner);
      }
    }
    return out;
  }
  private static told(kind: number, left: number, up: number, corner: number): number {
    if (kind < 3) { return [0, left, up][kind]!; }
    if (kind === 3) { return (left + up) >> 1; }
    const near = left + up - corner, [a, b, c] = [Math.abs(near - left), Math.abs(near - up), Math.abs(near - corner)];
    return a <= b && a <= c ? left : b <= c ? up : corner;
  }
}

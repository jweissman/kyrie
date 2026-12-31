import { crc32, deflateSync } from 'node:zlib';
import type { Picture } from 'kyr-cartographer';

// Paintings written to a file, laid on the page's own night.
export class Pictures {
  static readonly night = [10, 11, 14] as const;
  static bitmap({ wide, tall, rgba }: Picture): Buffer {
    const head = 54, out = Buffer.alloc(head + wide * tall * 4), [r, g, b] = this.night;
    out.write('BM', 0, 'latin1'); out.writeUInt32LE(out.length, 2); out.writeUInt32LE(head, 10);
    out.writeUInt32LE(40, 14); out.writeInt32LE(wide, 18); out.writeInt32LE(-tall, 22); out.writeUInt16LE(1, 26);
    out.writeUInt16LE(32, 28); out.writeUInt32LE(wide * tall * 4, 34);
    for (let i = 0; i < rgba.length; i += 4) {
      const a = rgba[i + 3]! / 255, dark = 1 - a;
      out[head + i] = rgba[i + 2]! * a + b * dark; out[head + i + 1] = rgba[i + 1]! * a + g * dark;
      out[head + i + 2] = rgba[i]! * a + r * dark; out[head + i + 3] = 255;
    }
    return out;
  }
  // The same as a PNG, as clear as it is: for what is laid over another picture.
  static png({ wide, tall, rgba }: Picture): Buffer {
    const rows = Buffer.alloc((wide * 4 + 1) * tall), head = Buffer.alloc(13);
    for (let y = 0; y < tall; y++) {
      rows.set(rgba.subarray(y * wide * 4, (y + 1) * wide * 4), y * (wide * 4 + 1) + 1);
    }
    head.writeUInt32BE(wide, 0); head.writeUInt32BE(tall, 4); head.set([8, 6, 0, 0, 0], 8);
    return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), this.chunk('IHDR', head),
      this.chunk('IDAT', deflateSync(rows, { level: 1 })), this.chunk('IEND', Buffer.alloc(0))]);
  }
  private static chunk(kind: string, data: Buffer): Buffer {
    const out = Buffer.alloc(data.length + 12);
    out.writeUInt32BE(data.length, 0); out.write(kind, 4, 'latin1'); out.set(data, 8);
    out.writeUInt32BE(crc32(out.subarray(4, data.length + 8)), data.length + 8);
    return out;
  }
  static async clear(picture: Picture, path: string, quality = 86): Promise<void> {
    await Bun.write(path, await new Bun.Image(this.png(picture)).webp({ quality }).bytes());
  }
  static async write(picture: Picture, path: string, quality = 86): Promise<void> {
    const image = new Bun.Image(this.bitmap(picture));
    await Bun.write(path, await (path.endsWith('.png') ? image.png() : image.webp({ quality })).bytes());
  }
}

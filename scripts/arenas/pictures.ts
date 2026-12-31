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
  static async write(picture: Picture, path: string, quality = 86): Promise<void> {
    const image = new Bun.Image(this.bitmap(picture));
    await Bun.write(path, await (path.endsWith('.png') ? image.png() : image.webp({ quality })).bytes());
  }
}

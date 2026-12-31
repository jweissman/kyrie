import { mkdirSync } from 'node:fs';
import type { Picture } from 'kyr-cartographer';
import { ArenaSheets } from '../../src/topology/arenas/arena-sheets';
import { Arenas } from '../../src/topology/arenas/arenas';
import { Pictures } from './pictures';

// An arena written out for whoever plays in it: its sheet (<kind>.json), and its painting in tiles of so many squares by
// so many (<column>-<row>.webp), the first of them at the corner that the sheet's box begins at.
//   bun scripts/arenas/tiles.ts <folder> <kind> [points to a square] [key]
class Tiles {
  static readonly across = 10;
  // How many tiles are painted at a time, each way: what lies about them is painted too and left off.
  private static readonly many = 3;
  static cut({ wide, tall, rgba }: Picture, [x, y]: readonly [number, number], size: number): Picture {
    const [w, h] = [Math.min(size, wide - x), Math.min(size, tall - y)], out = new Uint8ClampedArray(w * h * 4);
    for (let j = 0; j < h; j++) { const at = ((y + j) * wide + x) * 4; out.set(rgba.subarray(at, at + w * 4), j * w * 4); }
    return { wide: w, tall: h, rgba: out, box: [0, 0, 0, 0] };
  }
  static async write(folder: string, kind: string, unit: number, key: string): Promise<void> {
    const arena = Arenas.of(kind, key), sheet = ArenaSheets.of(arena), { across, many } = this;
    const [left, top, wide, tall] = sheet.box, by = across * many, to = `${folder}/${arena.kind}`;
    mkdirSync(to, { recursive: true });
    await Bun.write(`${to}.json`, JSON.stringify({ ...sheet, picture: { unit, across } }));
    for (let y = 0; y < tall; y += by) {
      for (let x = 0; x < wide; x += by) {
        const part = ArenaSheets.picture(arena, unit, [left + x, top + y, Math.min(by, wide - x), Math.min(by, tall - y)]);
        for (let j = 0; j * across * unit < part.tall; j++) {
          for (let i = 0; i * across * unit < part.wide; i++) {
            const tile = this.cut(part, [i * across * unit, j * across * unit], across * unit);
            await Pictures.write(tile, `${to}/${x / across + i}-${y / across + j}.webp`, 80);
          }
        }
      }
    }
  }
}
const [folder = '.', kind = 'great-hall', unit = '48', key = 'one'] = process.argv.slice(2);
await Tiles.write(folder, kind, Number(unit), key);

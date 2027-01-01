import { mkdirSync } from 'node:fs';
import { CutStone, FloorLight, LooseLook, LooseThings, type FloorPlan, type Point, type Strip } from 'kyr-cartographer';
import { ArenaSheets } from '../../src/topology/arenas/arena-sheets';
import { Pictures } from './pictures';

// A row of pictures in a file: how large each is, in points, and how many of those there are to a square; the point of
// each that is over its middle on the floor; and how many ways it is turned. Under the row is its shadow, the same way.
interface Shown { file: string; size: Point; unit: number; foot: Point; turns: number }

// What is loose on a floor, pictured by itself (<kind>/loose/...), and the light of the floor that it is to be laid in
// (<kind>/light.webp).
export class LooseTiles {
  // It says what to add to the sheet.
  static async write(plan: FloorPlan, folder: string, name: string): Promise<object> {
    const { floor, looks, gems } = LooseThings.apart(plan), kinds: Record<string, object> = {};
    mkdirSync(`${folder}/${name}/loose`, { recursive: true });
    for (const [kind, first] of looks) {
      const { strip, light, broken, spilled } = LooseLook.of(plan, first, { cold: true }), pieces: object[] = [];
      for (const [i, { strip: piece, ...told }] of broken.entries()) {
        pieces.push({ ...await this.kept(piece, folder, `${name}/loose/${kind}-broken-${i + 1}.webp`), ...told });
      }
      const left = spilled && { ...await this.kept(spilled, folder, `${name}/loose/${kind}-spilled.webp`),
        paths: LooseLook.paths(spilled) };
      kinds[kind] = { ...await this.kept(strip, folder, `${name}/loose/${kind}.webp`), ...light && { light },
        paths: LooseLook.paths(strip), ...left && { spilled: left }, broken: pieces };
    }
    // A gem is dark, and what lights it is laid over it as strongly as it is lit; no light of the floor's falls on
    // that.
    for (const { cut = 'spire' } of gems) {
      const { dark, lit } = CutStone.drawn({ cut, unit: 48, face: CutStone.face(plan) });
      kinds[`gem-${cut}`] = { ...await this.kept(dark, folder, `${name}/loose/gem-${cut}.webp`),
        lit: await this.kept(lit, folder, `${name}/loose/gem-${cut}-lit.webp`) };
    }
    const light = FloorLight.of(ArenaSheets.relief(floor, FloorLight.unit, { cold: true }));
    await Pictures.write(light, `${folder}/${name}/light.webp`, 90);
    return { kinds, light: { file: `${name}/light.webp`, unit: FloorLight.unit } };
  }
  private static async kept({ size, unit, foot, turns, ...picture }: Strip, folder: string,
    file: string): Promise<Shown> {
    await Pictures.clear({ ...picture, box: [0, 0, 0, 0] }, `${folder}/${file}`, 86);
    return { file, size, unit, foot, turns };
  }
}

import type { FloorPlan, Picture } from 'kyr-cartographer';
import { ArenaSheets } from '../../src/topology/arenas/arena-sheets';
import { Pictures } from './pictures';

// path: where its picture is, in the arena's own folder; unit: how many points of it there are to a square, from the
// corner that the sheet's box begins at; strength: how strongly it is shown.
export interface Flat { path: string; unit: number; strength: number }

// A floor as it is seen from the one over it (DR-703), down a stair and past the edge: one still picture, with nobody
// in it, of less contrast than the floor that is stood on and of hardly any colour but the dark's.
export class SeenBelow {
  // How strongly a floor that is under another is seen from it: 0 is not at all. This one number is the whole of it.
  static readonly strength = 0.78;
  private static readonly unit = 12;
  // What its tones are drawn in toward, by how much; how much of its colour goes; and the tint of what is left.
  private static readonly grey = { at: 70, much: 0.6, lost: 0.45, tint: [0.92, 0.97, 1.1] } as const;
  // Nothing of one that no stair goes up from.
  static async write(plan: FloorPlan, to: string): Promise<Flat | undefined> {
    if (!plan.leaving.some(l => l.goes === 'up' && l.by === 'stair')) { return undefined; }
    const { unit, strength } = this, path = '/below.webp';
    await Pictures.clear(this.picture(plan, unit), `${to}${path}`, 80);
    return { path, unit, strength };
  }
  static picture(plan: FloorPlan, unit: number, part?: Picture['box']): Picture {
    const whole = ArenaSheets.painted(plan, unit, part), rgba = new Uint8ClampedArray(whole.rgba);
    const { at, much, lost, tint } = this.grey;
    for (let i = 0; i < rgba.length; i += 4) {
      const grey = rgba[i]! * 0.3 + rgba[i + 1]! * 0.55 + rgba[i + 2]! * 0.15;
      for (const [k, by] of tint.entries()) {
        rgba[i + k] = (at + (rgba[i + k]! * (1 - lost) + grey * lost - at) * much) * by;
      }
    }
    return { ...whole, rgba };
  }
}

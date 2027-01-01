import type { Look } from '../figure/inks';
import { Looks } from '../figure/inks';
import { Mesh, type Made } from '../figure/mesh';
import { FourFrame, FourMesh } from './four-mesh';
import { FourPoses } from './four-poses';
import { Hide } from './hide';
import type { Beast, Colours } from './kinds';
import { TwoFrame, TwoMesh } from './two-mesh';
import { TwoPoses } from './two-poses';

// How a beast of any kind goes: a row of its bones for a moment of each thing that it does.
export interface Goes { readonly strides: readonly [walk: number, run: number]; still(part: number): Float32Array; walk(part: number): Float32Array;
  run(part: number): Float32Array; strike(part: number): Float32Array; hurt(): Float32Array; falls(part: number): Float32Array }

// Any beast, made from its kind of body and its measures (DR-714).
export class BeastMade {
  // Its mesh, as a part of its own name in a mesh of many; and how it goes.
  static into(mesh: Mesh, name: string, beast: Beast): Goes {
    const hide = new Hide(mesh);
    if (beast.kind === 'four') {
      const to = new FourFrame(beast);
      mesh.part(name, () => { new FourMesh(hide, to); });
      return new FourPoses(to);
    }
    const to = new TwoFrame(beast);
    mesh.part(name, () => { new TwoMesh(hide, to); }, beast.bare);
    return new TwoPoses(to);
  }
  static all(beasts: Readonly<Record<string, Beast>>): { made: Made; goes: Record<string, Goes> } {
    const mesh = new Mesh(), goes = Object.fromEntries(Object.entries(beasts).map(([name, b]) => [name, this.into(mesh, name, b)]));
    return { made: mesh.made(), goes };
  }
  static look(name: string, { hide = [110, 90, 70], under = hide, bare = hide, mane = hide, horn = [200, 190, 166], eye = [16, 12, 11], wear = [88, 64, 46] }: Colours): Look {
    return { parts: [name], beast: true, inks: { ...Looks.plain, hair: hide, hose: under, skin: bare, trim: mane, white: horn, eye, leather: wear } };
  }
}

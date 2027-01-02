import type { Look } from '../figure/inks';
import type { Jointed } from '../figure/jointed';
import { Looks } from '../figure/inks';
import { Mesh, type Made } from '../figure/mesh';
import { BirdFrame } from './bird-frame';
import { BirdMesh } from './bird-mesh';
import { BirdPoses } from './bird-poses';
import { FourFrame } from './four-frame';
import { FourMesh } from './four-mesh';
import { FourPoses } from './four-poses';
import { Hide } from './hide';
import type { Beast, Colours } from './kinds';
import { SnakeFrame } from './snake-frame';
import { SnakeMesh } from './snake-mesh';
import { SnakePoses } from './snake-poses';
import { TwoFrame } from './two-frame';
import { TwoMesh } from './two-mesh';
import { TwoPoses } from './two-poses';

// How a beast of any kind goes: a row of its bones for a moment of each thing that it does.
export interface Goes { readonly strides: readonly [walk: number,
  run: number]; still(part: number): Float32Array; walk(part: number): Float32Array;
  run(part: number): Float32Array; strike(part: number): Float32Array; hurt(): Float32Array;
  falls(part: number): Float32Array;
  // Of one on four legs: it has run its head against something.
  readonly dazed?: (part: number) => Float32Array;
  // How it is put together, of one that can be thrown.
  readonly joints?: Jointed;
  // Of one with a sling alone: it goes round over its head.
  readonly whirl?: (part: number) => Float32Array;
  // And of one with a bow: it is drawn, and let go.
  readonly draws?: (part: number) => Float32Array; readonly looses?: (part: number) => Float32Array }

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
    if (beast.kind === 'bird') {
      const to = new BirdFrame(beast);
      mesh.part(name, () => { new BirdMesh(hide, to); });
      return new BirdPoses(to);
    }
    if (beast.kind === 'snake') {
      const to = new SnakeFrame(beast);
      mesh.part(name, () => { new SnakeMesh(hide, to); });
      return new SnakePoses(to);
    }
    const to = new TwoFrame(beast);
    mesh.part(name, () => { new TwoMesh(hide, to); }, beast.bare);
    return new TwoPoses(to);
  }
  static all(beasts: Readonly<Record<string, Beast>>): { made: Made; goes: Record<string, Goes> } {
    const mesh = new Mesh(),
      goes = Object.fromEntries(Object.entries(beasts).map(([name, b]) => [name, this.into(mesh, name, b)]));
    return { made: mesh.made(), goes };
  }
  // How tall and how wide each is in squares, as whoever stands there is told of (Stood), so that a sheet has room for
  // it.
  static room(beast: Beast): { tall: number; wide: number } {
    const { high, neck, head, tail, horn, wing = 0 } = beast;
    if (beast.kind === 'two') { return { tall: high / 100, wide: (beast.wide + beast.arm) / 230 }; }
    const far = Math.max(beast.long + (beast.kind === 'snake' ? head : 2 * Math.max(neck + head, tail)), 2 * wing);
    const up = beast.kind === 'snake' ? beast.aloft ?? 0 : neck * Math.max(0, beast.rise) + horn;
    return { tall: (high + up) / 100, wide: far / 230 };
  }
  static look(name: string,
    { hide = [110, 90, 70], under = hide, bare = hide, mane = hide, horn = [200, 190, 166], eye = [16, 12, 11],
    wear = [88, 64, 46] }: Colours): Look {
    return { parts: [name], beast: true,
      inks: { ...Looks.plain, hair: hide, hose: under, skin: bare, trim: mane, white: horn, eye, leather: wear } };
  }
}

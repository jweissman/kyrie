import { SolidChance } from './solid-chance';
import { LeafSheet } from './leaf-sheet';
import type { U, V } from './solid-types';

// How something of leaves is put: its middle, or its foot where it grows out of the ground; how large it is; how far
// it is turned; what colour, from a cold green at 0 to a yellow one at 1, or of a flower, from white to red; and how
// freely it goes with the wind; past 1 the colour goes on to copper. whole: it is never opened for whoever is under it.
// aloft: it is seen from one's own eyes alone.
export interface Leafy { kind: (typeof LeafSheet.names)[number]; at: V; size: number; turn?: number; hue?: number;
  free?: number; shade?: number; whole?: true; aloft?: true }

// All the leaves, grass and flowers of a place, each of them a picture (LeafSheet) that the wind moves.
export class Leafage {
  static readonly wide = 9;
  readonly chance = new SolidChance(91);
  private readonly all: number[] = [];
  get cards(): Float32Array { return new Float32Array(this.all); }
  put({ kind, at: [x, y, z], size, turn = 0, hue = 0.4, free = 1, shade = 1, whole, aloft }: Leafy): void {
    for (const n of [x, y, z, aloft ? -size : size, LeafSheet.names.indexOf(kind), turn, hue, free,
      whole ? -shade : shade]) { this.all.push(n); }
  }
  // Some of a kind, here and there on an oblong of the ground, where nothing keeps them off.
  strewn(many: number, [x, y, w, h]: readonly [number, number, number, number], look: Omit<Leafy, 'at' | 'size'> & { size: U;
    up?: number }, off?: (x: number, y: number) => boolean): void {
    const { chance: r } = this;
    for (let i = 0; i < many; i++) {
      const at: V = [r.of(x, x + w), r.of(y, y + h), look.up ?? 0];
      if (off?.(at[0], at[1])) { continue; }
      this.put({ ...look, at, size: r.of(...look.size), turn: look.kind === 'leaf' || look.kind === 'petal' ? r.of(0, 6.28)
        : r.of(-0.12, 0.12), hue: (look.hue ?? 0.4) + r.of(-0.18, 0.18), shade: r.of(0.8, 1.15) });
    }
  }
}

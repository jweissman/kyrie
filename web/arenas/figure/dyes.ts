import type { V } from './space';

// What cloth is the colour of: what people can dye wool and linen with, and what they leave undyed. rich: the strong
// ones, of much dye or a dear one, for those who can pay.
interface Dye { rgb: V; rich?: true }
export type DyeName = keyof typeof Dyes.all;

export class Dyes {
  // Green is weld with woad over it.
  static readonly all = {
    linen: { rgb: [182, 172, 148] }, wool: { rgb: [150, 136, 114] }, grey: { rgb: [116, 110, 102] },
    walnut: { rgb: [98, 74, 54] }, tan: { rgb: [136, 106, 74] }, gall: { rgb: [64, 61, 62] },
    madder: { rgb: [144, 84, 64] }, woad: { rgb: [84, 98, 112] }, weld: { rgb: [158, 138, 82] },
    green: { rgb: [96, 102, 70] }, russet: { rgb: [124, 78, 54] }, plum: { rgb: [100, 72, 80] },
    scarlet: { rgb: [136, 42, 40], rich: true }, blue: { rgb: [50, 66, 108], rich: true },
    gold: { rgb: [178, 140, 58], rich: true }, purple: { rgb: [88, 50, 82], rich: true },
  } as const satisfies Readonly<Record<string, Dye>>;
  // One of them, a little uneven: no two cloths come from a vat alike. by: a number from 0 to 1.
  static vat(name: DyeName, by = 0.5): V {
    return Dyes.all[name].rgb.map(n => Math.round(n * (0.9 + 0.2 * by))) as unknown as V;
  }
  static some(rich: boolean): DyeName[] {
    return (Object.entries(Dyes.all) as [DyeName, Dye][]).filter(([, d]) => !!d.rich === rich).map(([name]) => name);
  }
}

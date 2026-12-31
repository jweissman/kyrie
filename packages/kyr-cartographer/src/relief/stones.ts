import type { FloorPlan, Made } from '../plan-types';
import type { StructureTheme } from '../structure-types';
import type { Colour } from './brush';

// The stone of a floor: of its flags, of the tops of its walls, and of their faces; what colour its lamps are, and the
// light that is everywhere; what is let into its floors; and the two its tiles are of, by turns.
export interface Stone { floor: Colour; rock: Colour; face: Colour; lamp: Colour; air: Colour; inlay?: Colour;
  tiles?: readonly [Colour, Colour] }

export class Stones {
  static readonly made: Record<Made, Stone> = {
    built: { floor: [118, 107, 92], rock: [62, 57, 52], face: [118, 107, 92], lamp: [1, 0.66, 0.38],
      air: [0.82, 0.8, 0.82] },
    cut: { floor: [112, 98, 80], rock: [60, 52, 45], face: [112, 98, 80], lamp: [1, 0.66, 0.38],
      air: [0.82, 0.8, 0.82] },
    cave: { floor: [96, 84, 68], rock: [54, 47, 41], face: [96, 84, 68], lamp: [1, 0.66, 0.38],
      air: [0.82, 0.8, 0.82] } };
  // Each kind of building is of a stone and a light of its own.
  static readonly themes: Record<StructureTheme, Stone> = {
    manor: { floor: [142, 130, 112], rock: [126, 114, 100], face: [150, 112, 88], lamp: [1.05, 0.74, 0.42],
      air: [0.76, 0.72, 0.7], tiles: [[196, 186, 168], [40, 36, 36]] },
    works: { floor: [92, 100, 102], rock: [70, 80, 82], face: [96, 110, 112], lamp: [0.62, 0.95, 0.92],
      air: [0.66, 0.74, 0.78], inlay: [180, 150, 70] },
    palace: { floor: [188, 180, 164], rock: [206, 196, 174], face: [198, 184, 154], lamp: [1, 0.8, 0.48],
      air: [0.86, 0.84, 0.82], tiles: [[220, 212, 196], [190, 178, 158]] },
    garden: { floor: [156, 148, 126], rock: [150, 142, 120], face: [164, 152, 124], lamp: [0.98, 0.82, 0.52],
      air: [0.94, 0.96, 0.92], inlay: [120, 136, 140] },
    dusk: { floor: [150, 144, 134], rock: [158, 148, 134], face: [158, 146, 128], lamp: [1.28, 0.8, 0.4],
      air: [0.7, 0.73, 0.86] },
    night: { floor: [74, 72, 84], rock: [38, 36, 48], face: [78, 74, 94], lamp: [0.46, 1.02, 0.6],
      air: [0.52, 0.52, 0.66], inlay: [120, 230, 160] },
    mossed: { floor: [96, 98, 82], rock: [74, 82, 60], face: [104, 108, 88], lamp: [0.8, 0.86, 0.52],
      air: [0.72, 0.8, 0.72], inlay: [150, 166, 96] },
    sandstone: { floor: [168, 134, 90], rock: [150, 116, 72], face: [176, 138, 86], lamp: [1.05, 0.68, 0.34],
      air: [0.74, 0.68, 0.62] },
    ice: { floor: [120, 146, 164], rock: [158, 186, 204], face: [128, 166, 192], lamp: [0.6, 0.8, 0.98],
      air: [0.62, 0.72, 0.84] },
    basalt: { floor: [66, 60, 62], rock: [44, 40, 44], face: [74, 66, 68], lamp: [1.15, 0.52, 0.2],
      air: [0.66, 0.6, 0.64], inlay: [214, 120, 50] },
    coral: { floor: [176, 170, 152], rock: [150, 150, 138], face: [178, 174, 158], lamp: [0.9, 0.84, 0.62],
      air: [0.72, 0.8, 0.84], inlay: [60, 120, 124] },
    temple: { floor: [152, 134, 100], rock: [104, 86, 58], face: [160, 136, 94], lamp: [1.05, 0.76, 0.4],
      air: [0.8, 0.76, 0.7] },
    arena: { floor: [134, 104, 82], rock: [82, 54, 44], face: [140, 92, 72], lamp: [1.1, 0.56, 0.3],
      air: [0.76, 0.7, 0.68], inlay: [112, 40, 32] },
    dungeon: { floor: [104, 102, 84], rock: [56, 58, 48], face: [98, 98, 80], lamp: [1.02, 0.7, 0.38],
      air: [0.7, 0.74, 0.7], inlay: [54, 46, 36] },
    institute: { floor: [112, 120, 124], rock: [58, 66, 72], face: [108, 118, 122], lamp: [0.86, 0.78, 0.6],
      air: [0.7, 0.76, 0.82] },
    arcology: { floor: [122, 120, 128], rock: [74, 70, 86], face: [116, 110, 132], lamp: [0.8, 0.62, 1.05],
      air: [0.66, 0.66, 0.74], inlay: [190, 170, 226] } };
  static of({ made, shapes }: FloorPlan): Stone { return shapes ? this.themes[shapes.theme] : this.made[made]; }
}

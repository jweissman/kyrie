import type { Box, Side } from './plan-types';
import { motifs } from './relief/motifs';

export type Motif = keyof typeof motifs;
// Coordinates in hundredths of the parent. Elevations in hundredths of a floor square, turns clockwise.
export type Part = readonly [name: string] | readonly [name: string, x: number, y: number, w: number, h: number,
  lift?: number, turn?: Side];
export type Recipes = Readonly<Record<string, readonly Part[]>>;
export interface Prop { name: string; parts: readonly Layer[] }
export interface Layer { at: Box; lift: number; turn: Side; draw: Motif | Prop }

// Resolve only the chosen patterns. The resulting fixture travels as plain values, with no need for a catalog
// in the reader. One footprint keeps all its parts together through placement, discovery and turning the map.
export class PropPatterns {
  constructor(private readonly recipes: Recipes) {}
  of(name: string): Prop { return this.pattern(name, []); }
  private pattern(name: string, path: string[]): Prop {
    if (path.includes(name)) { throw new Error(`Circular prop: ${[...path, name].join(' / ')}`); }
    const parts = this.recipes[name];
    if (!Object.hasOwn(this.recipes, name) || !parts?.length || Object.hasOwn(motifs, name)) {
      throw new Error(`Unknown, empty or shadowed prop: ${name}`);
    }
    return { name, parts: parts.map(([part, x = 0, y = 0, w = 100, h = 100, lift = 0, turn = 0]) => {
      if (x < 0 || y < 0 || w <= 0 || h <= 0 || x + w > 100 || y + h > 100 || lift < 0
        || ![0, 1, 2, 3].includes(turn)) {
        throw new Error(`Bad placement of ${part} in ${name}`);
      }
      const draw = Object.hasOwn(motifs, part) ? part as Motif : this.pattern(part, [...path, name]);
      return { at: [x / 100, y / 100, w / 100, h / 100], lift: lift / 100, turn, draw };
    }) };
  }
}

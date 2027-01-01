import type { Box } from './plan-types';

// A pair of fittings made by the same hands. The names also identify the building sets in the picker.
export const traditions = {
  river: { name: 'River merchant', chair: 'gabledchair', portal: 'quaygate',
    terms: ['oak', 'green shutters', 'ceramics', 'gable'] },
  highland: { name: 'Highland', chair: 'pegchair', portal: 'fellgate',
    terms: ['pegged timber', 'wool', 'stone lintel'] },
  southern: { name: 'Southern court', chair: 'latticechair', portal: 'courtarch',
    terms: ['pierced screen', 'painted plaster', 'arcade', 'water channel'] },
  woodland: { name: 'Woodland', chair: 'bentchair', portal: 'boughgate',
    terms: ['branch', 'bentwood', 'leaf tracery', 'suspended lamps'] },
  imperial: { name: 'Imperial', chair: 'bronzechair', portal: 'statearch',
    terms: ['porphyry', 'bronze feet', 'geometric border'] },
  coastal: { name: 'Coastal poor', chair: 'sailchair', portal: 'sailgate',
    terms: ['limewash', 'salvaged planks', 'rope', 'patched canvas'] },
} as const;
export type Tradition = keyof typeof traditions;
type Pair = typeof traditions[Tradition];
export type RegionalPiece = Pair['chair'] | Pair['portal'];

export class Traditions {
  static readonly all = Object.keys(traditions) as Tradition[];
  private static readonly index = new Map<string, Tradition>(this.all.flatMap(id =>
    [traditions[id].chair, traditions[id].portal].map(kind => [kind, id] as const)));
  static of(kind: string): Tradition | undefined { return this.index.get(kind); }
  static portal(kind: string): boolean {
    const id = this.of(kind);
    return !!id && traditions[id].portal === kind;
  }
  // Only the end squares bear the lintel. Keep the two inner squares open in either orientation.
  static posts([x, y, w, h]: Box): Box[] {
    return w > h ? [[x, y, 1, h], [x + w - 1, y, 1, h]] : [[x, y, w, 1], [x, y + h - 1, w, 1]];
  }
}

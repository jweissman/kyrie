import type { ItemCatalog } from '../item-catalog';
import type { World } from 'kyr-lang';
import { Knowing } from './knowing';

// Whether something is a treasure, and whose: the engine's reading, through the knowledge boundary's door (Knowing).
export class Treasure {
  static find(w: World, id: string): boolean { return Knowing.find(w, id); }
  static coin(w: World, id: string): boolean { return Knowing.looseCoin(w, id); }
  static use(catalog: ItemCatalog, w: World, id: string): string | undefined { return Knowing.use(catalog, w, id); }
  static theirs(w: World, id: string, company: string): string | undefined { return Knowing.theirs(w, id, company); }
}

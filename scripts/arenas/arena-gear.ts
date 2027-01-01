import '../../src/boot/preload';
import { join, resolve } from 'node:path';
import { ItemCatalog } from '../../src/item-catalog';

interface Named { id: string; name: string }
type Table = Record<string, { name: string; slot?: string }>;

// What the page of one figure (web/arenas/figure) may choose from, read from the catalogue as the site is built: the
// callings, and the places of the sheet with whatever is worn in each.
export class ArenaGear {
  private static readonly data = resolve(import.meta.dir, '../../data/catalog');
  private static readonly files = ['armour', 'arms', 'gear', 'wonders', 'arcana', 'implements.generated'];
  private static titled(name: string): string { return name[0]!.toUpperCase() + name.slice(1); }
  static async all(): Promise<{ callings: Named[]; places: (Named & { things: Named[] })[] }> {
    const { classes } = await Bun.file(join(this.data, 'classes.json')).json() as { classes: Table };
    const read = await Promise.all(this.files.map(async f =>
      (await Bun.file(join(this.data, 'items', `${f}.json`)).json() as { items: Table }).items));
    const things = read.flatMap(t => Object.entries(t));
    return { callings: Object.entries(classes).map(([id, { name }]) => ({ id, name })),
      places: [...new Set(ItemCatalog.bodyPlan)].map(id => ({ id, name: this.titled(id),
        things: things.filter(([, t]) => t.slot === id).map(([thing, { name }]) =>
        ({ id: thing, name: this.titled(name) })) })) };
  }
}

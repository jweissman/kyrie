import type { Creature, ItemInstance } from '../creature';
import { Callings } from '../ports/callings';
import { CharacterFacts } from '../rules/character-facts';
import { Identities } from '../rules/identities';
import { Overlays } from '../overlays';
import type { ItemCatalog } from '../item-catalog';

// Where a thing is kept, for the pack to part what is worn or in hand from the supplies a journey uses up and from
// everything else carried (the owner, 9 November: everything carried and worn shown alike); and, for what was packed
// at the start, where it came from: the calling's kit, or the life before (Overlays gives each its own id); and the
// slot it is worn in.
export class ItemStow {
  static of(catalog: ItemCatalog, c: Creature, i: ItemInstance, light: boolean):
    { stow: 'worn' | 'supplies' | 'carried'; packed?: string; slot?: string } {
    const slot = catalog.get(i.definition).slot;
    const stow = i.equipped ? 'worn' : catalog.find(i.definition)?.category === 'consumable' || light || this.supplies.has(i.definition)
      ? 'supplies' : 'carried';
    const packed = i.id === Overlays.gearId(c.id, i.definition) ? this.packed(catalog, c, i.definition) : undefined;
    return { stow, ...packed ? { packed } : {}, ...slot ? { slot } : {} };
  }
  // What a journey uses up that the catalog does not call consumable: food, fire, the means of a camp.
  private static readonly supplies = new Set(['rations', 'firewood', 'bedroll', 'flask', 'waterskin', 'lamp_oil']);
  private static packed(catalog: ItemCatalog, c: Creature, kind: string): string {
    const calling = c.classId ? Callings.table()[Identities.given.resolve('classes', c.classId)] : undefined;
    if (Overlays.classGear(catalog, c).includes(kind)) {
      return `Packed when you set out: ${calling ? `${this.an(calling.name.toLowerCase())}'s` : 'your'} kit.`;
    }
    // From the life before only what that life gives (a drifter's cloak): a harness come with a loadout, and the
    // weapon of the calling, had both been "from your days as a drifter" (OR-12494).
    const life = c.backgroundId ? CharacterFacts.given.backgrounds()[c.backgroundId] : undefined;
    return life?.gear?.includes(kind) ? `Yours from your days as ${this.an(life.name.toLowerCase())}.`
      : 'Yours when you set out.';
  }
  // "an explorer", not "a explorer" (round 5).
  private static an(word: string): string { return `${/^[aeiou]/.test(word) ? 'an' : 'a'} ${word}`; }
}

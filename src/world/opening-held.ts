import type { CreatureGenerationContext } from '../content';
import { Overlays } from '../overlays';
import { Callings } from '../ports/callings';
import { Canon } from '../canon/canon';
import { ItemCatalog } from '../item-catalog';

// A life drawn into an opening that takes its gear (the oubliette: the captain's men took everything but the flint in
// a boot): it begins with nothing in hand, and what it had carried, as its calling, standing and own gear outfit it,
// lies in the opening's world, in the thing the opening names (Morrow's strongbox in the granary), to be taken back.
// A prisoner had lit a torch and a candle in the pit, against the authored flint (the oubliette's sheets, 6 December).
export class OpeningHeld {
  // What the life carried, by catalog kind: its own gear, its calling's arms, armour and gear, and a light.
  static gear(member: CreatureGenerationContext): string[] {
    const catalog = ItemCatalog.of(undefined), klass = member.classId && member.outfit !== 'own'
      ? Callings.of(Canon.resolve('classes', member.classId)) : undefined;
    const arms = [member.weapon ?? klass?.weapons[0], member.armor ?? klass?.armor[0]]
      .flatMap(k => k ? [ItemCatalog.wielded(member.raceId, k)] : []);
    return [...new Set([...member.gear ?? [], ...arms, ...Overlays.classGear(catalog, member)]
      .filter(k => catalog.has(k)).map(k => catalog.itemId(k)))];
  }
  // The life as taken: nothing of its own in hand.
  static taken(member: CreatureGenerationContext): CreatureGenerationContext {
    return { ...member, outfit: 'own', gear: [] };
  }
  // The Kyr that keeps it in the opening's thing: each an item of its kind, the life's own.
  static lines(kinds: string[], box: string): string[] {
    const catalog = ItemCatalog.of(undefined);
    return kinds.map((k, n) => `  Item held_${n + 1} ${JSON.stringify(`your ${catalog.get(k).name.toLowerCase()}`)} `
      + `is ${k} in ${box}.`);
  }
}

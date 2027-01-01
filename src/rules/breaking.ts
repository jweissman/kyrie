import type { ItemKind } from './catalog-schema';

// How a thing breaks, by the SRD 3.5's table of hardness and hit points: what a blow must get past before it does any
// harm to it, and how much harm it bears.
export interface Breaks { hardness: number; hits: number }

// Things that wear out (OR-14307, DR-710). A thing whose kind breaks keeps the hit points it has left on itself
// (ItemInstance.hits), once it has lost any: harmed, it serves as it did; at none it is broken, and gives nothing until
// it is mended. What strikes a shield is Shields' to say.
export class Breaking {
  // What a fight by turns is told of it, in one place: nothing yet, so that no shield of the main game wears. Were this
  // { wears: true }, it would be as the hall has it (HallRules), and OR-14307 says what else would change.
  static readonly inFights: { wears?: true } = {};
  // An enchantment makes what it is laid on harder to break, by two of hardness and ten hit points to each point of it
  // (the SRD's).
  static enchanted(breaks: Breaks, plus: number): Breaks {
    return { hardness: breaks.hardness + 2 * plus, hits: breaks.hits + 10 * plus };
  }
  // The hit points left in a thing: its own, or all its kind's; none to say of what does not break.
  static left(kind: { breaks?: Breaks }, item: { hits?: number }): number | undefined {
    return kind.breaks && Math.min(item.hits ?? kind.breaks.hits, kind.breaks.hits);
  }
  static broken(item: { hits?: number }): boolean { return item.hits === 0; }
  // What a thing keeps of its harm as it becomes another kind: no more than that kind has whole, and nothing where that
  // kind does not break.
  static kept(kind: { breaks?: Breaks }, hits: number | undefined): { hits?: number } {
    return hits === undefined || !kind.breaks || hits >= kind.breaks.hits ? {} : { hits };
  }
  // Whether what a saved thing says of itself can be so.
  static sound(kind: { breaks?: Breaks }, { hits }: { hits?: number }): boolean {
    return hits === undefined || !!kind.breaks && Number.isSafeInteger(hits) && hits >= 0 && hits < kind.breaks.hits;
  }
  // Why a broken thing is not put on.
  static refusal(name: string): string {
    return `The ${name.toLowerCase()} is broken, and gives nothing until it is mended`;
  }
  // What is wrong in how the catalogue has a kind of armour, or how it breaks: every suit that was made by hands and
  // guards at all breaks.
  static unfit({ armor, breaks, category, spares, slot, modifiers, hooks }: ItemKind): string[] {
    const made = category === 'armor' && !!armor && armor.type !== 'inherent' && armor.ac > 0;
    return [...armor && !Number.isInteger(armor.ac) ? ['armour needs an integer ac'] : [],
      ...made && !breaks ? ['a suit of armour needs a hardness and hit points'] : [],
      ...breaks && !(Number.isSafeInteger(breaks.hardness) && breaks.hardness >= 0
        && Number.isSafeInteger(breaks.hits) && breaks.hits > 0) ? ['what breaks needs a hardness and hit points'] : [],
      // It is gone at a blow, and whatever else it gave would have to go with it.
      ...spares && (!slot || armor || breaks || modifiers || hooks) ? ['what takes one blow is worn, and gives nothing else']
        : []];
  }
}

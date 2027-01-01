import type { ItemInstance } from '../creature';
import type { ItemDefinition } from '../item-catalog';
import { Breaking } from '../rules/breaking';

// What a shield's card says of how it breaks (OR-14307), where shields wear: the hall's page of things asks for it, and
// no card of the main game does while nothing wears there (Breaking.inFights). Only a shield is ever harmed by a blow,
// as the books have it that armour on a body cannot be struck at; so a suit's card says nothing of it.
export class WearTold {
  static says(kind: ItemDefinition, item: Pick<ItemInstance, 'hits'> = {}): string | undefined {
    const left = Breaking.left(kind, item), { breaks } = kind;
    if (kind.slot !== 'shield' || left === undefined) { return undefined; }
    if (!left) { return 'Broken: it guards nothing until it is mended.'; }
    const worn = left === breaks!.hits ? `It breaks after ${left} points of harm.`
      : `It breaks after ${left} more, of ${breaks!.hits} points of harm.`;
    return `${worn} A blow it turns does it ${breaks!.hardness} less harm than it would do you, but never less than 1.`;
  }
}

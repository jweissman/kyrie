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
    const turns = `It takes ${breaks!.hardness} off the harm of each blow it turns`;
    return left === breaks!.hits ? `${turns}, and breaks after ${left}.` : `${turns}, and breaks after ${left} more, of ${breaks!.hits}.`;
  }
}

import type { ItemCatalog, ItemDefinition } from '../item-catalog';
import type { World } from 'kyr-lang';
import type { Names } from '../presentation/known-names';

// What a thing for sale is beside what its buyer has on in the same place (body, hand): armour that turns less than
// the scale mail worn, a weapon lighter than the longsword carried, said on the purchase before it is made (the cold
// review of 1 November: inferior chitin armour bought with nothing to compare it to).
export class PurchaseCompare {
  // As its label says it, after the rest of its words.
  static said(versus: string): string { return versus ? ` · ${versus}` : ''; }
  // The comparison itself ("better than your scale mail"), carried on the row as its own field (Act.versus), never
  // read back from the label it is said in (OR-9547).
  static of(catalog: ItemCatalog, world: World, kind: string, at: { recipient: string; names: Names }): string {
    const { recipient, names } = at, it = catalog.find(kind), slot = it?.slot;
    if (!it || !slot || !world.relates('wearing')) { return ''; }
    const worn = world.related('wearing').filter(r => r.args[1] === recipient).map(r => r.args[0]!)
      .find(id => catalog.find(world.one('itemKind', id) ?? '')?.slot === slot);
    const had = worn && catalog.find(world.one('itemKind', worn) ?? '');
    if (!worn || !had) { return ''; }
    const [mine, theirs] = [this.strength(it), this.strength(had)];
    if (mine === undefined || theirs === undefined) { return ''; }
    const yours = this.yours(names.get(worn) ?? had.name.toLowerCase());
    return mine > theirs ? `better than ${yours}` : mine < theirs ? `worse than ${yours}` : `as good as ${yours}`;
  }
  // A thing worn, as the comparison names it: "your" once, a thing of the company's own named "your shortbow" already
  // (careful-reader-v3-4, P113: "as good as your your shortbow", OR-10161).
  static yours(name: string): string { return `your ${name}`.replace(/^your (a|an|the|your) /i, 'your '); }
  // Armour by what it turns; a weapon by its die's average blow.
  private static strength(it: ItemDefinition): number | undefined {
    if (it.armorAc !== undefined || it.armor) { return it.armorAc ?? it.armor?.ac; }
    const dice = it.weapon && /(\d+)d(\d+)/.exec(String((it.weapon as { damage?: string }).damage ?? ''));
    return dice ? Number(dice[1]) * (Number(dice[2]) + 1) / 2 : undefined;
  }
}

import type { ItemCatalog, ItemDefinition } from '../item-catalog';
import type { World } from 'kyr-lang';
import { Creation } from '../rules/creation';
import type { Names } from '../presentation/known-names';
import type { GroupingContext } from '../presentation/grouping-types';
import { PronounWords } from './pronoun-words';
import { Words } from '../presentation/words';
import { WeaponMeasure } from '../presentation/weapon-measure';
import type { Creature } from '../creature';

// What a thing for sale is beside what its buyer has on in the same place (body, hand): armour that turns less than
// the scale mail worn, a weapon lighter than the longsword carried, said on the purchase before it is made (the cold
// review of 1 November: inferior chitin armour bought with nothing to compare it to).
export class PurchaseCompare {
  // As its label says it, after the rest of its words.
  static said(versus: string): string { return versus ? ` · ${versus}` : ''; }
  // The comparison itself ("better than your scale mail"), carried on the row as its own field (Act.versus), never
  // read back from the label it is said in (OR-9547).
  // Of what its buyer's calling may not wear or wield, that, and no comparison (OR-13801): a thief had been sold splint
  // mail as better than her leather, for seventy coin of her seventy-two, and could never put it on.
  // holder: who has a thing in hand, by its id: a weapon is weighed as they would strike with it (WeaponMeasure), the
  // sheet's own reckoning, never by its die alone.
  static of(catalog: ItemCatalog, world: World, kind: string,
    at: { recipient: string; names: Names; holder?: (item: string) => Creature | undefined;
      member?: (id: string) => Creature | undefined; you?: string | undefined }): string {
    const { recipient, names } = at, it = catalog.find(kind), slot = it?.slot;
    if (!it || !slot || !world.relates('wearing')) { return ''; }
    const buyer = at.member?.(recipient);
    if (buyer && !Creation.canEquip(catalog, buyer, kind)) {
      const calling = Words.article((Creation.classOf(buyer.classId)?.name ?? '').toLowerCase());
      return `${calling} cannot ${slot === 'body' ? 'wear' : 'use'} it`;
    }
    const worn = world.related('wearing').filter(r => r.args[1] === recipient).map(r => r.args[0]!)
      .find(id => catalog.find(world.one('itemKind', id) ?? '')?.slot === slot);
    const had = worn && catalog.find(world.one('itemKind', worn) ?? '');
    if (!worn || !had) { return ''; }
    const who = it.weapon && at.holder?.(worn);
    const [mine, theirs] = who ? [WeaponMeasure.wielding(catalog, who, kind).mean, WeaponMeasure.of(catalog, who).mean]
      : [this.strength(it), this.strength(had)];
    if (mine === undefined || theirs === undefined) { return ''; }
    const own = this.yours(names.get(worn) ?? had.name.toLowerCase());
    // "Worse than his battleaxe" of another of the company, as the counter asks whom a thing is for (OR-13999).
    const yours = at.you && at.you !== recipient ? own.replace(/^your/, PronounWords.of(world, recipient, 'their')) : own;
    const near = Math.abs(mine - theirs) <= 0.05 * Math.max(mine, theirs);
    return near ? `as good as ${yours}` : mine > theirs ? `better than ${yours}` : `worse than ${yours}`;
  }
  // What putting on a thing carried takes off, said by the row that would (OR-11207): "Equip in place of Aphrodite".
  static instead({ catalog, names, holder }: Pick<GroupingContext, 'catalog' | 'names' | 'holder'>, id: string): string {
    const pack = holder?.(id)?.state.inventory ?? [], tool = pack.find(i => i.id === id);
    const off = tool ? catalog.displaced(pack, tool) : [];
    return off.length ? ` in place of ${Words.listed(off.map(o => Words.definite(names.get(o.id)
      ?? catalog.get(o.definition).name)))}` : '';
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

import { Creation } from '../../rules/creation';
import type { Body } from './body';
import type { BodySource } from './source';
import { Written } from './written';
import type { Change } from 'kyr-lang';

// What each of them owns and wears of the things that the world names, and what of it they could wield.
export class Belongings implements BodySource {
  readonly writes = ['ownedItem', 'wearing', 'proficient'];
  readonly revised = ['proficient'];
  readonly creature = ['inventory', 'classId', 'training', 'origin'];
  each(body: Body): Change[] {
    const { c, company, band: { scope } } = body, { has, kinds, catalog } = scope, all = c.state.inventory ?? [];
    // A thing of no kind that the catalog has is refused here, by its name.
    for (const item of all) { catalog.get(item.definition); }
    const mine = all.filter(i => scope.itemIds.has(i.id));
    // What they could wield of what they carry, for the company alone (belongings.kyr's equip_item, the only reader,
    // equips what a member owns): said of everyone, it had been three facts in four of a world (construction.md §6);
    // said of every kind, a recruit's facts named the kinds of placements held back far off (OR-9360).
    const wields = company ? kinds.filter(k => mine.some(i => i.definition === k.id)
      && Creation.canEquip(catalog, c, k.id)) : [];
    return [...has.has('ownedItem') ? [...Written.whole(body, 'ownedItem', mine.map(i => i.id), true),
      ...has.has('wearing') ? Written.whole(body, 'wearing', mine.filter(i => i.equipped).map(i => i.id), true) : []] : [],
    ...has.has('proficient') ? Written.whole(body, 'proficient', wields.map(k => k.id)) : []];
  }
}

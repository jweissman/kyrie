import { Content } from '../content';
import { MechanicsText } from '../presentation/mechanics-text';
import { SpellSchools } from '../presentation/spell-schools';
import type { ArenaAbility } from 'kyr-lang';
import type { MemberRow } from '../presentation/screen-types';

// A member's techniques and spells as the company's book shows them: what each does at their level, what it costs,
// and what it needs in hand ("Set Spear" was listed for a ranger with a bow, and said nothing of a spear: the cold
// evaluation, M17-73). A fight offers it only with such a weapon (see Battle).
export class AbilityRows {
  // Worked out once for each set of abilities, qualities and level, not on every page (OR-1362): what each says is
  // the catalogue's and the member's numbers'. The few lately asked for are kept; never changed by a reader.
  // Kept for each installation's abilities (Content.abilities is the installation's: OR-8702, campaign isolation).
  static of(m: { abilities?: string[]; attributes?: Record<string, number>; level: number }): MemberRow['abilities'] {
    const catalogue = Content.abilities;
    let kept = this.kept.get(catalogue);
    if (!kept) { kept = new Map(); this.kept.set(catalogue, kept); }
    const key = JSON.stringify([m.abilities ?? [], m.attributes ?? {}, m.level]), had = kept.get(key);
    if (had && this.keeping) { return had; }
    const rows = this.made(m);
    kept.delete(key); kept.set(key, rows);
    if (kept.size > 32) { kept.delete(kept.keys().next().value!); }
    return rows;
  }
  private static readonly kept = new WeakMap<object, Map<string, MemberRow['abilities']>>();
  // Off (the screen's oracle), every row is worked out afresh.
  static keeping = true;
  private static made(m: { abilities?: string[]; attributes?: Record<string, number>; level: number }):
    MemberRow['abilities'] {
    return (m.abilities ?? []).map(id => Content.abilities.find(a => a.id === id)).filter(a => !!a)
      .map(a => ({ id: a.id, name: a.name, cost: a.cost ?? 0, price: MechanicsText.price(a),
        ...SpellSchools.field([a.id]),
        text: [MechanicsText.full(a, { ...m.attributes, level: m.level, bonusSpellDC: 0 }), this.needs(a)]
          .filter(Boolean).join(' ') }));
  }
  private static needs(a: ArenaAbility): string {
    return a.requires?.interceptWeapon ? 'Only with a spear, or another weapon that sets against a charge, in hand.' : '';
  }
}

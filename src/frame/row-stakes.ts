import { Attending } from '../presentation/attending';
import type { Choice } from '../presentation/choice-list';
import type { Menu } from './menu-model';
import type { Staked } from './row-depth';

// What a row's act stakes (its coin, its hours, its one try), wherever the row was made: the act's own row says it, and
// a row made anew for the place's four or for a lens, from the glance's words and command, had said nothing (OR-11567:
// "Sit down across from Morwen" under Ways, people, things and time). Found by the command both do.
export class RowStakes {
  private readonly by = new Map<string, Staked>();
  constructor(menu: Menu) {
    for (const c of Attending.all([...(menu.scene?.subjects ?? []).flatMap(s => s.choices), ...menu.choices])) {
      if (c.command && (c.costs || c.final || c.spends)) { this.by.set(c.command, c); }
    }
  }
  of(row: Choice): Staked {
    const act = row.costs || row.final || row.spends || !row.command ? undefined : this.by.get(row.command);
    return act ? { ...act.costs ? { costs: act.costs } : {}, ...act.final ? { final: act.final } : {},
      ...act.spends ? { spends: act.spends } : {},
      ...row.disabled ? { disabled: row.disabled } : {} } : row;
  }
}

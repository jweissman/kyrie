import { Attending } from '../presentation/attending';
import { ChoiceList, type Choice } from '../presentation/choice-list';
import type { Menu } from './menu-model';
import type { Staked } from './row-depth';

// What a row's act stakes (its coin, its hours, its one try), wherever the row was made: the act's own row says it, and
// a row made anew for the place's four or for a lens, from the glance's words and command, had said nothing (OR-11567:
// "Sit down across from Morwen" under Ways, people, things and time). Found by the command both do. A way of an hour or
// more stakes its hours as a try does (OR-12068: a walk of an hour and a half was found out by walking it, said only of
// the row lit). And a fight it begins, how that would go, in the reckoning's few words (Mark.brief, OR-13461): a player
// who looked for it before the first fight of a life had found none on the row (careful-reader-v3-16, P78).
export class RowStakes {
  private readonly by = new Map<string, Staked>();
  constructor(menu: Menu) {
    for (const c of Attending.all([...(menu.scene?.subjects ?? []).flatMap(s => s.choices), ...menu.choices])) {
      const staked = RowStakes.own(c);
      if (c.command && staked) { this.by.set(c.command, staked); }
    }
  }
  // word: what a talk's row says at its press, being titled by it (FourAsks): what that costs is the row's to say.
  // "Averne Fennick: to join the company" had said her three coin only once it was pressed (OR-13388).
  of(row: Choice, word?: Choice): Staked {
    const staked = word?.priced ? { costs: word.priced.coin, ...RowStakes.terms(word) }
      : RowStakes.own(row) ?? (row.command ? this.by.get(row.command) : undefined);
    return { ...staked, ...row.disabled ? { disabled: row.disabled } : {} };
  }
  // What its coin is for ("6 coin for a week").
  private static terms({ priced }: Choice): Staked { return priced?.terms ? { terms: priced.terms } : {}; }
  // What a row's own fields say it stakes, none where it stakes nothing.
  private static own(c: Choice): Staked | undefined {
    const way = c.moves || ChoiceList.journey(c.command);
    const spends = c.spends ?? (way && c.minutes && c.minutes >= 60 ? c.minutes : 0);
    const fight = way ? undefined : c.marks?.find(m => m.kind === 'fight')?.brief;
    return c.costs || c.final || c.looks || c.fails || c.follows || spends || fight ? {
      ...c.costs ? { costs: c.costs, ...this.terms(c) } : {},
      ...c.final ? { final: c.final } : {}, ...spends ? { spends } : {}, ...c.follows ? { follows: c.follows } : {},
      ...c.looks ? { looks: c.looks } : {}, ...c.fails ? { fails: c.fails } : {},
      ...fight ? { fight } : {} } : undefined;
  }
}

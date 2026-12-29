import { LevelDrain } from '../rules/level-drain';
import type { Creature } from '../creature';
import type { Reckoning, Sides } from './danger-sense';

// What the company reckoned of a fight before it began, by who would be in it and how each stands: a fight joined
// is reckoned as it was foreseen until something in it has changed (someone hurt, a spell spent). Each reckoning is
// a few fights played out, and two of them had said two things of one fight a breath apart: "Easily won: Sable
// reckons it is no match for you" over the attack on a great centipede, then, the fight begun and no blow struck,
// "Traubon reckons you would likely beat it, but Sable could fall" (the fresh playtest of 7 November).
// One a band falls on the company with is foreseen as the way in to it was reckoned, where that was asked: said by the
// other question, what the company would come to by striking first, a gallery's dead went from "no match for you" on
// the row to "though not unhurt" on the page it opened (impatient-presser-v3-12, P103; OR-13502).
export class Foreseen {
  private static readonly most = 200;
  static keep(kept: Map<string, Reckoning>, who: Pick<Sides, 'ours' | 'foes'>, said: Reckoning, falls = false): Reckoning {
    kept.set(this.lineup(who, falls), said);
    if (kept.size > this.most) { kept.delete(kept.keys().next().value!); }
    return said;
  }
  // falls: whether the band fell on the company, and it is in the moment that gives (Battle.opening).
  static of(kept: ReadonlyMap<string, Reckoning>, who: Pick<Sides, 'ours' | 'foes'>, falls: boolean): Reckoning | undefined {
    return (falls ? kept.get(this.lineup(who, true)) : undefined) ?? kept.get(this.lineup(who, false));
  }
  private static lineup({ ours, foes }: Pick<Sides, 'ours' | 'foes'>, falls: boolean): string {
    return JSON.stringify([falls, ...[ours, foes].map(side => side.toSorted((a, b) => a.id.localeCompare(b.id))
      .map((c: Creature) => [c.id, c.state.hp, c.state.mana, LevelDrain.level(c), (c.state.ready ?? []).flat().length,
        (c.state.inventory ?? []).filter(i => i.equipped).map(i => i.definition).sort()]))]);
  }
}

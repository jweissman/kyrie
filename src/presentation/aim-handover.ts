import type { Screen } from './screen-types';
import type { Promoted } from './glance-types';
import type { Continuance } from './aim-continuity';
import type { Situation } from './promotion';

// Where nothing is followed and nothing is led, the life's own errand taken up is the gold (OR-9648): a contested
// opening's drama is followed without being chosen (ContestedLead), and once the mill let the company go nothing was
// followed, so the yard led nothing and said nothing (the gold walk on the deployed page stopped there, after
// Morrow). Its row (HeldActs.follow: Resolve to …, follow:<aim>) is led with, the player choosing it still: nothing is
// followed for them. Only the errand the life itself sets (Screen aims' own: its origin's or its standing's), never
// a story's aim; never while one of the company is down (the care leads), nor where the aim's continuance says more.
export class AimHandover {
  static readonly said = 'Your own errand goes on from here.';
  static led(screen: Pick<Screen, 'aims'>, acts: Promoted[], continuance: Continuance | undefined, s: Situation):
    { acts: Promoted[]; continuance?: Continuance } {
    const kept = { acts, ...continuance ? { continuance } : {} };
    const aims = screen.aims ?? [];
    if (continuance || s.down || aims.some(a => a.followed) || acts.some(a => a.continues)) { return kept; }
    const own = new Set(aims.filter(a => a.own).map(a => a.id));
    const row = acts.find(a => a.choice.startsWith('follow:') && own.has(a.choice.slice('follow:'.length)));
    if (!row) { return kept; }
    const gold: Promoted = { ...row, continues: true, aspects: [...new Set([...row.aspects, 'undertaking' as const])] };
    return { acts: [gold, ...acts.filter(a => a !== row)],
      continuance: { kind: 'gilded', witness: row.choice, said: AimHandover.said } };
  }
}

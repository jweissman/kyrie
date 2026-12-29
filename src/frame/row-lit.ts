import type { Choice } from '../presentation/choice-list';
import type { PlaceAsked } from './place-question';

// The row the light rests on as a page of the place comes (PlaceAsked.lit), one for every client: Enter takes it, so
// it is what the page itself asks for. The gold first, wherever on the page it stands, a page turned to for it last:
// the light had rested on a way out while the gold pointed below (OR-12832). With no gold, the first row that is no
// danger: it had rested on the eels and on the drop, and a hurried hand that pressed Enter went to its death by the
// page's own offer. A row spent or shut is never lit while another is open.
export class RowLit {
  static on(asked: PlaceAsked | undefined): PlaceAsked | undefined {
    if (!asked) { return asked; }
    const lit = this.of(asked);
    return lit ? { ...asked, lit: lit.id } : asked;
  }
  private static of(asked: PlaceAsked): Choice | undefined {
    const open = asked.rows.filter(r => !r.spent && !r.disabled), gold = open.filter(r => this.bears(asked, r, 'undertaking'));
    return gold.find(r => !this.turns(r)) ?? gold[0] ?? open.find(r => this.safe(asked, r)) ?? open[0] ?? asked.rows[0];
  }
  // The same, but none that is a danger, spent or shut: what a page is left by for no reason of its own (TalkOnward).
  static safest(asked: PlaceAsked): Choice | undefined {
    const lit = this.of(asked);
    return lit && !lit.spent && !lit.disabled && this.safe(asked, lit) ? lit : undefined;
  }
  // A page turned, which does nothing: More…, a kind's rows, Back to the four.
  private static turns(r: Choice): boolean { return /^focus:(?:page:|place$)/.test(r.command ?? ''); }
  // Not to be taken back, a risk said on its row, or a mark of danger on it.
  private static safe(asked: PlaceAsked, r: Choice): boolean {
    return this.turns(r) || !r.grave && !r.risk && !this.bears(asked, r, 'danger');
  }
  // Whether a row bears a mark of this kind on the page as it is asked.
  static bears(asked: Pick<PlaceAsked, 'marks'>, r: Choice, aspect: 'undertaking' | 'danger'): boolean {
    return (asked.marks[r.id] ?? []).some(l => l.witnesses.some(w => w.aspects.includes(aspect)));
  }
}

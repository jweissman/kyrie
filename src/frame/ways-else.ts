import type { Choice } from '../presentation/choice-list';
import type { Leaf } from '../presentation/fold';
import type { PlaceAsked } from './place-question';
import { QuestionPages } from './question-pages';
import { WaysRow } from './ways-row';

// "Something else…" in a client that draws no lenses, where the four have More ways… among them: it goes inside that
// row's page and is no fifth row of the place's (DR-267, OR-13760). Only where that page has room for it within its own
// four. A client that draws the lenses reads none of this: their rest is behind the menu's mark.
export class WaysElse {
  // The place's first page: whether the turn to the rest stands within a row of it (PlaceAsked.within).
  static first(asked: PlaceAsked, asks: Record<string, Choice[]>): PlaceAsked {
    const behind = asks[WaysRow.id]?.length ?? 0;
    return asked.lens && behind && behind < QuestionPages.acts && asked.rows.some(r => r.id === WaysRow.id)
      ? { ...asked, within: WaysRow.id } : asked;
  }
  // The page that row asks, with the turn after its ways and the turn's own mark.
  static asked(ways: PlaceAsked, first: PlaceAsked | undefined): PlaceAsked {
    const turn = first?.within ? first.lens : undefined;
    return turn ? { ...ways, lens: turn, marks: { ...ways.marks, [turn.id]: first!.marks[turn.id] ?? [] } } : ways;
  }
  // The turn as such a client lists it on the page shown: none where a row of the page holds it.
  static turn(place: PlaceAsked): Choice[] { return place.lens && !place.within ? [place.lens] : []; }
  // The page's marks as such a client draws them: the row that holds the turn bears what is under both.
  static marks(place: PlaceAsked): Record<string, Leaf[]> {
    const { within, lens, marks } = place;
    return within && lens ? { ...marks, [within]: [...marks[within] ?? [], ...marks[lens.id] ?? []] } : marks;
  }
}

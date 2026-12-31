import type { Choice } from '../presentation/choice-list';
import type { Leaf } from '../presentation/fold';
import type { PlaceAsked } from './place-question';
import { QuestionPages } from './question-pages';
import { StandingRow } from './standing-row';
import { TimeRow } from './time-row';
import { WaysRow } from './ways-row';

// "Something else…" where the four have More ways… among them: it goes inside that row's page, and is no fifth row of
// the place's (DR-267, OR-13760). It is every client's control until the lenses are earned (PlaceAsked.controls), and
// after that a client's that draws none (PlaceAsked.lens): the others have their rest behind the menu's mark. Only
// where that page has room for it within its own four.
export class WaysElse {
  // The place's first page: whether the turn to the rest stands within a row of it (PlaceAsked.within), which bears
  // what is under both. apart: the wait, where it is all the rest there is and no page of the place has it
  // (PlaceRest.pages): it is the turn then.
  static first(asked: PlaceAsked, asks: Record<string, Choice[]>, apart: readonly Choice[]): PlaceAsked {
    const behind = asks[WaysRow.id]?.length ?? 0, on = this.control(asked);
    const turn = on ?? asked.lens ?? apart.find(c => TimeRow.is(c));
    if (!turn || !behind || behind >= QuestionPages.acts || !asked.rows.some(r => r.id === WaysRow.id)) {
      return asked;
    }
    const within = { ...asked, within: WaysRow.id };
    return on ? { ...within, marks: this.both(asked, WaysRow.id, on) } : { ...within, lens: turn };
  }
  // The page that row asks, with the turn after its ways and the turn's own mark: to the place's page and none of the
  // ways, so by the place's own command (Focusing: focus:place:<page>).
  static asked(ways: PlaceAsked, first: PlaceAsked | undefined): PlaceAsked {
    const on = first?.within ? this.past(this.control(first)) : undefined;
    const turn = on ?? (first?.within ? this.past(first.lens) : undefined);
    return turn ? { ...ways, ...on ? { controls: [...ways.controls, on] } : { lens: turn },
      marks: { ...ways.marks, [turn.id]: first!.marks[turn.id] ?? [] } } : ways;
  }
  private static past(turn: Choice | undefined): Choice | undefined {
    return turn && { ...turn, ...turn.command ? { command: turn.command.replace(/^focus:page:/, 'focus:place:') } : {} };
  }
  // The control that turns to the rest, where the page has one.
  private static control({ controls }: PlaceAsked): Choice | undefined {
    return controls.find(c => c.id === StandingRow.turn);
  }
  // Whether a row of the page asks for more of the place already: More ways…, More to do here…, or a danger's own.
  static more(c: Choice): boolean {
    return [WaysRow.id, 'place:things'].includes(c.id) || !!c.command?.startsWith('focus:page:');
  }
  // The controls as a page draws them, and the turn as a client with no lenses lists it: none where a row holds it.
  static controls(place: PlaceAsked): Choice[] {
    return place.within ? place.controls.filter(c => c.id !== StandingRow.turn) : place.controls;
  }
  static turn(place: PlaceAsked): Choice[] { return place.lens && !place.within ? [place.lens] : []; }
  // The page's marks as a client with no lenses draws them.
  static marks(place: PlaceAsked): Record<string, Leaf[]> {
    return place.within && place.lens ? this.both(place, place.within, place.lens) : place.marks;
  }
  private static both({ marks }: PlaceAsked, row: string, turn: Choice): Record<string, Leaf[]> {
    return { ...marks, [row]: [...marks[row] ?? [], ...marks[turn.id] ?? []] };
  }
}

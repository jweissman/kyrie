import type { Choice } from '../presentation/choice-list';
import type { PlaceAsked } from './place-question';

// The quiet row that comes to the page of how the company stands (StandingPage, DR-630), for a client that draws no
// aside: at the end of the place's own rows, on their last page, for whoever has no keys and has not thought to press
// the place's name. Where that page has its four it stands under them, in the line the turn to more would have had.
// No other client draws it, and no page of the place gives up an act for it.
export class StandingRow {
  static readonly id = 'place:standing';
  static readonly turn = 'place:more';
  static readonly view = 'standing';
  // Options is in its words, for whoever looks for that alone; a press on the place's name says the same to a reader.
  static readonly row: Choice = { id: StandingRow.id, label: 'How you stand, and Options', tone: 'company',
    command: `view:${StandingRow.view}` };
  // What stands after the rows of the page shown: nothing where another page of the place's follows (turned to by a
  // control, a lens or, in the pitch dark, a counted row of the page), on the company's own pages, or on what is asked
  // in place of the four; but where the wait is all the rest there is, and stands among the ways asked for (WaysElse),
  // the quiet row stands after it there.
  static of(place: PlaceAsked, asking = ''): Choice[] {
    if (asking && place.lens && place.lens.id !== this.turn) { return [this.row]; }
    return asking || place.controls.length || place.lens || place.self?.on
      || place.rows.some(r => r.id === this.turn) ? [] : [this.row];
  }
}

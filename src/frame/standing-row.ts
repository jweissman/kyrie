import type { Choice } from '../presentation/choice-list';
import type { PlaceAsked } from './place-question';

// The quiet row that comes to the page of how the company stands (StandingPage, DR-630), for a client that draws no
// aside: at the end of the place's own rows, on their last page, for whoever has no keys and has not thought to press
// the place's name. Never a fifth: where the last page has its four, a page turned to after it has this row alone.
// No other client draws it, and no page of the place gives up an act for it.
export class StandingRow {
  static readonly id = 'place:standing';
  static readonly turn = 'place:more';
  static readonly most = 4;
  static readonly view = 'standing';
  // Options is in its words, for whoever looks for that alone; a press on the place's name says the same to a reader.
  static readonly row: Choice = { id: StandingRow.id, label: 'How you stand, and Options', tone: 'company',
    command: `view:${StandingRow.view}` };
  // The page of it alone, asked as anything asked in place of the four is (PlaceQuestion.asking), and left as they are.
  static readonly opener: Choice = { id: StandingRow.id, label: StandingRow.row.label, tone: 'company',
    children: [StandingRow.row] };
  // What stands after the rows of the page shown: nothing where another page of the place's follows (turned to by a
  // control, a lens or, in the pitch dark, a counted row of the page), on the company's own pages, or on what is asked
  // in place of the four.
  static of(place: PlaceAsked, asking = ''): Choice[] {
    if (asking || place.controls.length || place.lens || place.self?.on
      || place.rows.some(r => r.id === this.turn)) { return []; }
    return [place.rows.length < this.most ? this.row
      : { id: this.turn, label: place.page.at ? 'Next page' : 'Something else…', tone: 'way', note: this.row.label,
        command: `focus:ask:${this.id}` }];
  }
}

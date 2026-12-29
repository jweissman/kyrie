import type { Choice } from '../presentation/choice-list';
import { PlaceQuestion } from './place-question';
import type { Question } from './talk-question';
import type { HandPage } from './fight-hand';

// What the page shown is gone back from by, where no row of it is: a talk left, its trade put away (TalkAsked.dismiss),
// a page of a place turned back, or what is asked in place of the four put away (PlaceAsked.back). It is the engine's,
// one for every client, and each draws it as its own way out: the page a × in the corner and Escape, the Spectrum a
// cross in its console line, the terminal's back, the runner's page.back (the owner, 17 December: "it should always be
// available in the play environment ('back', 'take your leave') without needing a menu item"; DR-332, DR-540).
type Asked = Pick<Question, 'talk' | 'place'> | undefined;
export class WayOut {
  static of(q: Asked): Choice | undefined {
    const back = this.back(q), rows = q?.talk?.rows ?? q?.place?.rows ?? [];
    return rows.some(r => r.id === back?.id) ? undefined : back;
  }
  // The same, a row of the page or not: what Escape does. A row only where the page has nothing else to press, or the
  // aim's gold is where it goes. The way the company came is a way, and always a row.
  static back(q: Asked): Choice | undefined {
    const place = q?.place?.back;
    return q?.talk ? q.talk.dismiss : place?.id === PlaceQuestion.back ? place : undefined;
  }
  // The same of a page of a fight's hand turned to: a kind of move, what More… holds, whom a move is aimed at. Which
  // page of it is open is the client's (HandWalk), so it is asked of the page. The hand's first rows have none, nor its
  // threshold: the way out of a fight is a row (OR-13469).
  static hand(page: HandPage | undefined): Choice | undefined { return page?.back; }
}

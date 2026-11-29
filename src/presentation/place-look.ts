import type { Choice } from '../ui/choice-list';
import type { Exchange, Leaf } from './narrator';
import { SceneBudget } from './scene-budget';

// The rest of a place's telling, read by an act every player has (OR-2820; the nightly of 29 November: what a place
// tells past its three sentences at a glance, Low Water's "the ring is mud", had been read nowhere since the Look lens
// went with the one menu). Where the glance on coming somewhere holds back some of the place's own words (SceneBudget's
// held: whole sentences in the place's order, and what came of coming here left to a look), the place's question
// offers Look about among its rest: never one of the four, never a fifth beside them, on the first page after them
// (PlaceQuestion). It is the session's own command (focus:look, no time, no world fact, as asking a speaker to go on
// is), and it tells the place whole as what came of it, past the budget (Exchange.whole), once a visit: looked about,
// it is not offered again until the company comes somewhere again. Every client draws the row the question gives it
// and tells its answer so: the page's host, the Spectrum, the terminal and the runner.
// unread: the place, the turn it was glanced at, and its telling whole in paragraphs (the session keeps where it was
// looked about, so that the same place glanced again while the company stays does not offer it twice).
export interface Unread { place: string; at: number; lines: string[] }
export class PlaceLook {
  static readonly id = 'place:look';
  static readonly command = 'focus:look';
  static readonly label = 'Look about';
  static row(): Choice { return { id: this.id, label: this.label, tone: 'thing', command: this.command }; }
  // The answer, as the session's command says it (SessionFocus, which keeps what was left unread): the paragraphs, a
  // blank line between.
  static paragraphs(said: string): string[] { return said.split('\n\n').filter(Boolean); }
  // What came of looking about, as a client tells it at the place: each paragraph whole, past the budget.
  static exchange(said: string): Exchange {
    return { lines: this.paragraphs(said).map(text => ({ kind: 'telling' as const, text })), notes: [], tone: 'act',
      whole: true };
  }
  // The frame last told, told again with the place looked about: nothing of it told over the telling, only held.
  static told<F extends { leaf: Leaf }>(frame: F, said: string): F {
    const g = frame.leaf.glanced;
    return { ...frame, leaf: { ...frame.leaf, ...g ? { glanced: SceneBudget.held(g) } : {},
      exchange: this.exchange(said) } };
  }
}

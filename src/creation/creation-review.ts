import { Presses, type Held, type Press } from '../presentation/press';
import type { CreationStep, CreationStepId } from './creation-flow';
import type { PageHints } from './opening-pages';
import type { Figure } from './protocol';
import { FigureMark } from '../presentation/figure-mark';

// What creation says of how its choices are taken, and of what was taken, for every client (OR-1975; the owner, 28
// November: "these are consequential decisions; you should commit to them, and again at least be able to read about
// them").
// - The press: each step that settles who the life is (its people, its stars, its calling and art, its life before and
//   its trade, what sets it apart) is taken by a hold, a press reading it; how one presents and the name (written, or
//   another hand drawn) are taken at a press, being read where they are chosen. Since the owner's evening play of 28
//   November (OR-2228) the steps are taken in order of their weight, the presses first, and the name is held too, as a
//   spell taken in place of another is (CreationSpells); setting out is held long.
// - The review: before the life begins, what each step took (or would set out with, unchosen), each by the step it is
//   of, for a client to set out and go back to (CreationChoice 'to').
// - The sky: where each sign stands round the ring, by its month (a sign a twelfth of the turn), and the one overhead
//   as the page comes (the one chosen, else the one the life was drawn under), for the instrument the page reads it
//   through (OR-1976).
// figure: the figure of what was taken, where it has one of the design system's sizes (a calling's: FigureMark,
// OR-2512; a card's face, a cell of its own shape, is drawn by its own step alone).
export interface Reviewed { step: CreationStepId; head: string; name: string; figure?: Figure }
export class CreationReview {
  // Each consequential step, and the words of the row that takes what is read there.
  static readonly takes: Partial<Record<CreationStepId, string>> = { you: 'Be born of this people',
    sign: 'Be born under these stars', standing: 'Be born to this', calling: 'Take up this calling', specialty: 'Follow this way', minor: 'Study this art',
    before: 'Have lived this life', trade: 'Have followed this trade', perk: 'Take this to heart', card: 'Keep this card',
    instead: 'Learn this instead', name: 'Be called this' };
  static press(id: CreationStepId): Press | undefined {
    const take = CreationReview.takes[id];
    return take ? Presses.hold(take) : undefined;
  }
  // How a choice is made, said at the first step taken each way (OR-255, OR-1975, OR-2228): creation teaches the
  // grammar of commitment in turn (the owner, 28 November, evening: "we should use character creation flow as a way to
  // _document_ all the different ways we ask you to commit (ie short press/single tap, long press, 'ultralong' press"):
  // first the steps a press takes, then those a hold takes, and last the long hold that makes the life.
  // Coming to a row (the pointer over it, the arrow keys on it) or pressing it tells of it beside the question; holding
  // it takes it and goes on. Said nowhere, the first cold play's reader pressed Catfolk to read of it, and it was
  // chosen (OR-255, P2, P4); a tap had then still taken a sign blind on a phone (OR-1975).
  static readonly hows = { tap: 'Press one to choose it.',
    hold: 'From here a choice is held: press one to read of it; hold it, or press it again, to take it. Back undoes the choice.',
    made: 'Hold it a long while to make your character.' };
  // Setting out, the making's last: the long hold (Presses.made).
  static readonly made: Held = Presses.made('Make this life');
  // What the row says once it is taken, held lit until the life's first page comes (OR-10027: the careful reader's
  // second run, P16-18, pressed it again and saw its words go blank, which read as undone).
  static readonly setting = 'Made: setting out';
  // What each step is called in the review.
  static readonly heads: Record<CreationStepId, string> = { you: 'Ancestry', presenting: 'Presents', sign: 'Born under',
    standing: 'Standing',
    calling: 'Calling', specialty: 'Way', minor: 'Way', learn: 'First spells',
    instead: 'First spells', before: 'Before this', trade: 'Trade',
    perk: 'Perk', card: 'Carries', name: 'Name' };
  static review(steps: CreationStep[], name?: string): Reviewed[] {
    return steps.flatMap(step => {
      const value = step.chosen ?? step.drawn;
      const card = step.id === 'name' ? undefined : step.cards.find(c => c.id === value);
      const said = step.id === 'name' ? name : card?.name;
      return said ? [{ step: step.id, head: CreationReview.heads[step.id], name: said,
        ...card?.figure && FigureMark.square(card.figure) ? { figure: card.figure } : {} }] : [];
    });
  }
  // The sky's signs round the ring, a month apart in the months' order, and the one overhead.
  static sky(step: CreationStep): NonNullable<PageHints['sky']> {
    const turn = 360 / Math.max(1, step.cards.length), over = step.chosen ?? step.drawn;
    return { signs: step.cards.map((c, i) => ({ id: c.id, at: i * turn })), ...over ? { zenith: over } : {} };
  }
  // A step's own hints over the making's (making: CreationFlow.hints): the sky's stars where it asks the sky; and
  // where the step is one set of figures, all at once, and every card has its emblem (the callings', the owner's
  // pictures), the emblems as its instrument, on the folio, the encyclopedia's paper, whole (the owner, 2 December:
  // "If a page is going to prominently surface encyclopedia illustrations and entries, the entire page should
  // generally belong to the parchment aesthetic. Do not flicker a large piece of parchment onto an otherwise dark
  // glass composition"). Its paper has been the dark glass since (DR-096), and the making's one sky stands behind it as
  // behind every other step (OR-13303).
  static hinted(step: CreationStep, making: PageHints): PageHints {
    if (step.present === 'sky') { return { ...making, instrument: 'stars', sky: CreationReview.sky(step) }; }
    if (step.present === 'figures' && step.cards.every(c => c.art)) { return { ...making, instrument: 'emblems', theme: 'folio' }; }
    return making;
  }
}

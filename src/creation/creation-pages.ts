import type { CreationCard } from './creation-flow';

// A step of making a life as the engine asks it (OR-2411), its cards a page at a time and its ways out, for every
// client alike: the painted page had folded each step's cards four at a time (three and More… where there are more,
// ComposedCreation.Options) and drawn Back, Another country and Set out now as marks of its own
// (EdgeMark), the Spectrum folding them again and adding Set out now itself (ZxCreation), as the place's
// question does not need (PlaceQuestion pages its own rows).
// page: the cards shown now by id, which page of how many (the one that holds the card chosen comes first, and More…
// turns to the next, and on the last says that it goes round to the first: "More… (6 of 6)" was offered on a last page,
// impatient-presser-v3-13, P43), and More… where there is more than a page.
export interface StepPage { shown: string[]; at: number; of: number; more?: { label: string; aside: string } }
// A way out of the making: back a step, another country (at the first), or setting out at once with the rest as it
// stands; each its act, which a client sends, never mapped from its id.
export type CreationEdgeAct = 'back' | 'another' | 'set-out';
export interface CreationEdge { id: string; label: string; act: CreationEdgeAct; say?: string; glyph?: string }
export class CreationPages {
  static readonly per = 4;
  static of(step: { cards: Pick<CreationCard, 'id'>[]; chosen?: string }, turned = 0): StepPage {
    const cards = step.cards, folds = cards.length > this.per, per = folds ? this.per - 1 : cards.length;
    const of = folds ? Math.ceil(cards.length / per) : 1, chosen = cards.findIndex(c => c.id === step.chosen);
    const from = folds && chosen >= per ? Math.floor(chosen / per) : 0, at = (turned + from) % of;
    return { shown: (folds ? cards.slice(at * per, at * per + per) : cards).map(c => c.id), at, of,
      ...folds ? { more: { label: at + 1 < of ? 'More…' : 'Back to the first', aside: `${at + 1} of ${of}` } } : {} };
  }
  // The ways out where the making stands: Back where there is a step before, else Another country; and on a step,
  // setting out at once.
  static edges(back: boolean, onStep: boolean): CreationEdge[] {
    return [back ? { id: 'back', label: 'Back', act: 'back', glyph: 'back' }
      : { id: 'another', label: 'Another country', act: 'another', glyph: 'another' },
    ...onStep ? [{ id: 'set-out-now', label: 'Set out now', act: 'set-out' as const,
      say: 'Set out at once, the rest as it stands.' }] : []];
  }
}

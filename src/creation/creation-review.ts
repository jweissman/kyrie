import { Presses, type Press } from '../presentation/press';
import type { CreationStep, CreationStepId } from './creation-flow';
import type { PageHints } from './opening-pages';

// What creation says of how its choices are taken, and of what was taken, for every client (OR-1975; the owner, 28
// November: "these are consequential decisions; you should commit to them, and again at least be able to read about
// them").
// - The press: each step that settles who the life is (its people, its stars, its calling and art, its life before and
//   its trade, what sets it apart) is taken by a hold, a press reading it; how one presents, the first spells (each a
//   press that takes or lets go, the hand read as it is made) and the name (written, or another hand drawn) are taken
//   at a press, being read where they are chosen.
// - The review: before the life begins, what each step took (or would set out with, unchosen), each by the step it is
//   of, for a client to set out and go back to (CreationChoice 'to').
// - The sky: where each sign stands round the ring, by its month (a sign a twelfth of the turn), and the one overhead
//   as the page comes (the one chosen, else the one the life was drawn under), for the instrument the page reads it
//   through (OR-1976).
export interface Reviewed { step: CreationStepId; head: string; name: string }
export class CreationReview {
  // Each consequential step, and the words of the row that takes what is read there.
  static readonly takes: Partial<Record<CreationStepId, string>> = { you: 'Be born of this people',
    sign: 'Be born under these stars', calling: 'Take up this calling', specialty: 'Follow this way',
    before: 'Have lived this life', trade: 'Have followed this trade', perk: 'Take this to heart' };
  static press(id: CreationStepId): Press | undefined {
    const take = CreationReview.takes[id];
    return take ? Presses.hold(take) : undefined;
  }
  // How a choice is made, said once at the first step (OR-255, OR-1975).
  static readonly how = 'Press one to read of it; hold it to take it. Back undoes the choice.';
  // What each step is called in the review.
  static readonly heads: Record<CreationStepId, string> = { you: 'Ancestry', presenting: 'Presents', sign: 'Born under',
    calling: 'Calling', specialty: 'Way', learn: 'First spells', before: 'Before this', trade: 'Trade',
    perk: 'Sets you apart', name: 'Name' };
  static review(steps: CreationStep[], name?: string): Reviewed[] {
    return steps.flatMap(step => {
      const value = step.chosen ?? step.drawn;
      const said = step.id === 'name' ? name : step.many ? step.cards.filter(c => step.picked?.includes(c.id))
        .map(c => c.name).join(', ') : step.cards.find(c => c.id === value)?.name;
      return said ? [{ step: step.id, head: CreationReview.heads[step.id], name: said }] : [];
    });
  }
  // The sky's signs round the ring, a month apart in the months' order, and the one overhead.
  static sky(step: CreationStep): NonNullable<PageHints['sky']> {
    const turn = 360 / Math.max(1, step.cards.length), over = step.chosen ?? step.drawn;
    return { signs: step.cards.map((c, i) => ({ id: c.id, at: i * turn })), ...over ? { zenith: over } : {} };
  }
}

import { Presses } from '../presentation/press';
import { Words } from '../presentation/words';
import type { CreationStepId } from './creation-flow';
import { CreationReview } from './creation-review';
import type { Offers } from './protocol';

// What the making of a life asks of everyone, before any country is drawn or any catalog read: the steps CreationFlow
// will ask of a life offered so (CreationOffers), in its order, but those that hang on an answer (a cleric's god, a
// trade, a card). New Game promises these and no others (FirstChoice.step): it had promised "Your people … and what you
// did before" of a making that asks neither (OR-11564; held to the flow's own steps in test/small/creation-how).
export class CreationAsks {
  private static readonly named: [CreationStepId, string][] = [['you', 'your people'], ['presenting', 'how you present'],
    ['sign', 'the stars you were born under'], ['standing', 'your standing'], ['calling', 'your calling'],
    ['before', 'what you did before'], ['name', 'your name'], ['perk', 'a perk']];
  static of(offers?: Offers): CreationStepId[] {
    return this.named.map(([id]) => id).filter(id => this.asked(id, offers))
      .map((id, i) => ({ id, i, weight: Presses.weight(CreationReview.press(id)) }))
      .sort((a, b) => a.weight - b.weight || a.i - b.i).map(x => x.id);
  }
  // Said as one sentence: "How you present, the stars you were born under, …".
  static said(offers?: Offers): string {
    const words = new Map(this.named);
    return `${Words.upper(Words.listed(this.of(offers).map(id => words.get(id)!)))}.`;
  }
  // Whether more than one card is offered of it (all, where the offer names none; of standings, none), and it is not
  // left unasked.
  private static asked(id: CreationStepId, offers?: Offers): boolean {
    if (offers?.unasked?.includes(id)) { return false; }
    const open: Partial<Record<CreationStepId, string[] | undefined>> = { you: offers?.ancestries,
      calling: offers?.callings, perk: offers?.perks, standing: offers?.standings ?? [] };
    return (open[id]?.length ?? 2) > 1;
  }
}

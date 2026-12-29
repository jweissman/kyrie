import type { Glance } from './glance-types';
import type { Screen } from './screen-types';
import type { Asked, Choice } from './choice-list';
import type { Scene } from './scene';
import { Attending } from './attending';
import { Doable, type Row } from './doable';

// What one of the four does that the engine leads for a word within someone's talk, titled by it ("Ask Owain how
// many head came down", FourWords.title): it opens their talk with the word said in it, its answer told, at one press
// (OR-2324: it had only opened the talk, which offered the same question again, gold, so that every led talk took two
// presses). The row stays the talk (its id, its command, its marks, the same in every client); the session says the
// word once the talk it opened is open (PlaySession: the word after).
// The question's own act, and whom it is asked of, are bound to the row as it is offered (RowDepths, where it is given
// its title) and carried by it (Choice.asks), so that called otherwise, or stood on another page, it asks the same:
// what was asked had been found again at the press from the row's title and its place among the four (OR-8079, DR-544).
export class FourAsks {
  // What a row led for a question asks at its press, being called by it (Row.asks), and the word itself; none for one
  // called a talk, or by what the company needs.
  static bound(g: Glance, screen: Screen, talk: Choice, scene: Scene | undefined):
    { asks: Asked; word: Choice } | undefined {
    const row = Doable.one(g, screen, talk.id, talk.command), word = row.asks && this.word(scene, row, talk);
    const of = scene?.subjects.find(s => Attending.all(s.choices).some(c => c.id === talk.id))?.id;
    return word && word.command && word.act && of ? { asks: { act: word.act, command: word.command, of }, word }
      : undefined;
  }
  // What the row pressed by this command asks after it opens the talk, or none, as it was offered.
  static after(rows: readonly Choice[], command: string): Asked | undefined {
    return rows.find(r => r.command === command && r.asks)?.asks;
  }
  // The word within someone's talk a row led for it asks, as their talk holds it; none for any other row.
  private static word(scene: Scene | undefined, { for: led }: Pick<Row, 'for'>, c: Choice): Choice | undefined {
    if (!led || c.opens !== 'talk' || led === c.command || c.disabled) { return undefined; }
    const kids = c.children ?? Attending.all(scene?.subjects.flatMap(s => s.choices) ?? [])
      .find(k => k.id === c.id)?.children ?? [];
    const kid = Attending.all(kids).find(k => k.command === led && !k.children?.length);
    // Never a word that costs coin (OR-9890): a talk opened is no payment, by whatever row opened it. Nor one that
    // decides, ruling out others there (OR-10432): it is chosen with them before the player.
    return kid && !kid.disabled && !kid.costs && !kid.decides ? kid : undefined;
  }
}

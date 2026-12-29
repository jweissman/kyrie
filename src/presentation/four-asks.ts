import type { Glance, Promoted } from './glance-types';
import type { Screen } from './screen-types';
import type { Choice } from './choice-list';
import { SceneModel, type Scene } from './scene';
import { Attending } from './attending';
import { Doable } from './doable';
import { QuestionTitle } from './question-title';

// What one of the four does that the engine leads for a word within someone's talk, titled by it ("Ask Owain how
// many head came down", FourWords.title): it opens their talk with the word said in it, its answer told, at one press
// (OR-2324: it had only opened the talk, which offered the same question again, gold, so that every led talk took two
// presses). The row stays the talk (its id, its command, its marks, the same in every client); the session says the
// word once the talk it opened is open (PlaySession: the word after).
// asked: the place's question as it was asked of the frame the row was pressed on (its rows, how many are the four, and
// each row's title as it was drawn: RowDepths).
export interface FourAsked { glance?: Glance; screen: Screen;
  place?: { rows: Choice[]; promoted: number; depths?: Record<string, { title: string }> } }
export class FourAsks {
  // The word one of the four pressed by its command says after it opens the talk, or none: a talk led for a word within
  // it that the talk holds now.
  static after(asked: FourAsked, command: string): string | undefined {
    const { glance: g, place } = asked;
    const i = place?.rows.findIndex(r => r.command === command && r.opens === 'talk') ?? -1;
    // Whichever row is titled by its word, wherever the page has put it: past the four that stood where the offer had
    // them (promoted), as on every page of a site, "Ask Godwin Sallow to come with you" had opened a talk whose one
    // row was the same words again (OR-13385).
    const at = place?.rows[i], title = at && place!.depths?.[at.id]?.title;
    const says = at && (title === undefined ? i < place!.promoted : QuestionTitle.asks(title, at.label));
    const row = says ? at : undefined;
    const a = row && (g?.acts.find(x => x.choice === row.id) ?? g?.offer?.primary.find(o => o.choice === row.id));
    // The word the row is called by, and none other (OR-8201): a talk among the four the engine titles "Talk to Bran
    // Ross" (one the offer fills the four with, not one the glance leads for a word) had asked his question at its
    // press, its label not saying so; and one called by a word the engine led it for second had said nothing at all
    // ("Ask Aiden after Payn Sallow", his talk led for the bell: blind run v3-13). What it is called and what it does
    // are read of one row (Doable). Nor one whose question would not go into its room, and which says only "Talk to
    // Hadrian" (OR-12958: it had opened on "You ask Hadrian what lies under the fallen stones", unasked).
    const scene = a && g && Attending.place(SceneModel.build(asked.screen));
    return g && row && scene ? this.called(g, asked.screen, row, scene)?.command : undefined;
  }
  // The word a row says at its press, being called by it: none of one that says it is a talk (Row.needed: "Talk to
  // Ziven, to sell a silver sanctus-bell").
  static called(g: Glance, screen: Screen, row: Choice, scene: Scene | undefined): Choice | undefined {
    const { for: led, called, needed } = Doable.one(g, screen, row.id, row.command);
    return led !== undefined && called !== undefined && !needed && QuestionTitle.asks(called, row.label)
      ? this.word(scene, { for: led }, row) : undefined;
  }
  // The word within someone's talk a row led for it asks, as their talk holds it; none for any other row.
  static word(scene: Scene | undefined, a: Pick<Promoted, 'for' | 'inside'>, c: Choice): Choice | undefined {
    const led = a.for ?? a.inside?.[0]?.command;
    if (!led || c.opens !== 'talk' || led === c.command || c.disabled) { return undefined; }
    const kids = c.children ?? Attending.all(scene?.subjects.flatMap(s => s.choices) ?? [])
      .find(k => k.id === c.id)?.children ?? [];
    const kid = Attending.all(kids).find(k => k.command === led && !k.children?.length);
    // Never a word that costs coin (OR-9890): a talk opened is no payment, by whatever row opened it. Nor one that
    // decides, ruling out others there (OR-10432): it is chosen with them before the player.
    return kid && !kid.disabled && !kid.costs && !kid.decides ? kid : undefined;
  }
}

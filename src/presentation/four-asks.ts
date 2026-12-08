import { ActionIdentities } from 'kyr-lang';
import type { Glance, Promoted } from './glance-types';
import type { Screen } from './screen-types';
import type { Choice } from './choice-list';
import { SceneModel, type Scene } from './scene';
import { Attending } from './attending';

// What one of the four does that the engine leads for a word within someone's talk, titled by it ("Ask Owain how
// many head came down", FourWords.title): it opens their talk with the word said in it, its answer told, at one press
// (OR-2324: it had only opened the talk, which offered the same question again, gold, so that every led talk took two
// presses). The row stays the talk (its id, its command, its marks, the same in every client); the session says the
// word once the talk it opened is open (PlaySession: the word after).
// asked: the place's question as it was asked of the frame the row was pressed on (its rows, how many are the four).
export interface FourAsked { glance?: Glance; screen: Screen; place?: { rows: Choice[]; promoted: number } }
export class FourAsks {
  // The word one of the four pressed by its command says after it opens the talk, or none: a talk led for a word within
  // it that the talk holds now. Its row, so that the session knows the act it performs by identity (Choice.act).
  static after(asked: FourAsked, command: string): Choice | undefined {
    const { glance: g, place } = asked;
    const i = place?.rows.findIndex(r => r.command === command && r.opens === 'talk') ?? -1;
    const row = i >= 0 && i < place!.promoted ? place!.rows[i] : undefined;
    const a = row && (g?.acts.find(x => x.choice === row.id) ?? g?.offer?.primary.find(o => o.choice === row.id));
    return row && a ? this.word(Attending.place(SceneModel.build(asked.screen)), a, row) : undefined;
  }
  // The word within someone's talk a row led for it asks, as their talk holds it; none for any other row.
  // The word is the talk's row of the act it is led for, by that act's identity (OR-8079: Promoted.forAct, Choice.act);
  // by its command only where the act it is led for has none (an act the engine makes, not one declared).
  static word(scene: Scene | undefined, a: Pick<Promoted, 'for' | 'forAct' | 'inside'>, c: Choice): Choice | undefined {
    const led = a.for ?? a.inside?.[0]?.command, act = a.for ? a.forAct : undefined;
    if (!led || c.opens !== 'talk' || led === c.command || c.disabled) { return undefined; }
    const kids = Attending.all(c.children ?? Attending.all(scene?.subjects.flatMap(s => s.choices) ?? [])
      .find(k => k.id === c.id)?.children ?? []).filter(k => !k.children?.length);
    const same = act ? kids.filter(k => ActionIdentities.same(k.act, act)) : [];
    const kid = same.length === 1 ? same[0] : same.find(k => k.command === led) ?? (act ? undefined
      : kids.find(k => k.command === led));
    return kid && !kid.disabled ? kid : undefined;
  }
}

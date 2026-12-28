import type { Choice } from '../presentation/choice-list';
import type { Leaf } from '../presentation/fold';
import type { SceneSubject } from '../presentation/scene';
import { Attending } from '../presentation/attending';
import { NamedIn } from '../presentation/named-in';
import { Typography } from '../presentation/typography';
import { Words } from '../presentation/words';
import type { ToldPart } from './scene-told';

// Somebody or something a page has just told of, by the name it told, and the row that reaches them.
export interface Told { name: string; row: Choice; thing?: true }
// What is read for them: what the page says, in every client's order (SceneTold); who and what is here; the rows of the
// four, and those past them, with their marks (PlaceMarks).
interface Past { told: readonly ToldPart[]; subjects: readonly SceneSubject[]; four: readonly Choice[];
  rest: readonly Choice[]; marks: Record<string, Leaf[]> }
// Whom the page has just told of, among the rows past its four (DR-500; the owner's blind players, of thirteen pages
// in seventeen: "Oswy Hart … is here", and no word of him in the menu but "Ways, people, things and time ›"). The page
// the turn goes to begins with them, and the turn is called by them. People first, in the order they are told of; then
// a thing told of whose row has something in it for the company (a find in a pack: OR-11202), never each herb and
// cart. Read from what the page draws, so that it holds for as long as the page says it.
export class JustTold {
  // The letters of a row on a phone at 390, less its mark's cell and the one after it: the turn is one line of it.
  static readonly line = 32;
  // Whoever has a row among the four is not looked for past them, whatever else could be done with them there.
  static of({ told, subjects, four, rest, marks }: Past): Told[] {
    const page = this.words(told), had = new Set<string>();
    const named = subjects.map(s => ({ s, at: page.search(NamedIn.of(s.name)), thing: this.things.has(s.kind) }))
      .filter(({ s, at }) => at >= 0 && s.kind !== 'companion' && !s.state && !this.reaches(s, four))
      .sort((a, b) => Number(a.thing) - Number(b.thing) || a.at - b.at);
    return named.flatMap(({ s, thing }) => {
      const row = this.reaches(s, rest.filter(c => !had.has(c.id)));
      if (!row || (thing && !this.gives(marks[row.id] ?? []))) { return []; }
      had.add(row.id);
      return [{ name: s.name, row, ...thing ? { thing: true as const } : {} }];
    });
  }
  private static readonly things: ReadonlySet<string> = new Set(['thing', 'animal']);
  // The turn by whom it leads to, then how many more: as many names as one line of a phone has room for, a long one
  // passed over for the next; none where no name fits. n: the rows behind the turn, all told.
  static turn(told: readonly Told[], n: number): string | undefined {
    let said: string | undefined, names: string[] = [];
    for (const name of new Set(told.map(t => Words.definite(t.name)))) {
      const next = [...names, name], more = n - next.length;
      const words = Words.upper(Words.listed([...next, ...more > 0 ? [`${more} more`] : []]));
      if (words.length + 2 <= this.line) { names = next; said = words; }
    }
    return said;
  }
  // The row that reaches somebody: talking to them or looking at it, else the first of what is done with them, else one
  // that names them (Morwen Ashlock's hand of cards).
  private static reaches(s: SceneSubject, rest: readonly Choice[]): Choice | undefined {
    const own = Attending.all(s.choices).sort((a, b) => Number(!!b.opens) - Number(!!a.opens));
    return own.flatMap(c => rest.filter(r => r.id === c.id || (!!r.command && r.command === (c.command ?? c.id))))[0]
      ?? (s.kind === 'thing' ? undefined : rest.find(c => NamedIn.of(s.name).test(Typography.curl(c.label))));
  }
  // What the page says as it is drawn, the roll of who is here with it (their likenesses, where a client draws them),
  // less what is kept for a deliberate look.
  static words(told: readonly ToldPart[]): string {
    return told.flatMap(p => p.kind === 'setting' ? p.look ? [] : [...p.lines, ...p.presence, ...p.roll ? [p.roll] : []]
      : p.kind === 'happened' ? p.lines.map(l => l.text) : 'lines' in p ? p.lines : 'text' in p ? [p.text] : [])
      .map(t => Typography.curl(t)).join(' ');
  }
  private static gives(leaves: readonly Leaf[]): boolean {
    return leaves.some(l => l.witnesses.some(w => w.aspects.length > 0 || w.weighs));
  }
}

import type { Choice } from '../presentation/choice-list';
import type { SceneSubject } from '../presentation/scene';
import { Attending } from '../presentation/attending';
import { Typography } from '../presentation/typography';
import { SceneTold, type ToldPart } from './scene-told';
import type { Question } from './talk-question';

// The things of a place told of in this stay, each at the revision of the game it was told at (so that the same frame
// asked again tells the same): kept by the session with the question last asked (SessionFocus.Told), and gone with the
// place. No client is sent it.
export interface ThingsTold { place: string; at: Record<string, number> }
// A row acts on a thing the page has told of (OR-11658, OR-11589): "Look closely at the sack", "Put an ear to the
// humming stone" and a blasting charge to be set off had each been one of the four at a place whose few sentences had
// left the thing out (SceneBudget holds a scene to three), and no page after said it, the place not told again. So the
// first page of a stay with a row on a thing says the thing's own line, its first sentence, where the page does not
// say it already: once in the stay, whatever is done there.
export class RowsTold {
  static of(question: Question, at: { place?: string; revision: number; before?: ThingsTold }):
    { question: Question; things?: ThingsTold } {
    const { told, place, resting } = question, { before, revision } = at;
    if (!told || !place || !resting || !at.place || place.says) {
      return { question, ...before ? { things: before } : {} };
    }
    const seen = { ...before?.place === at.place ? before.at : {} }, page = this.words(told), lines: string[] = [];
    for (const s of resting.scene.subjects.filter(x => x.kind === 'thing' && x.says?.length)) {
      const line = SceneTold.sentences(s.says![0]!)[0];
      if (!line) { continue; }
      const drawn = page.includes(line), first = (seen[s.id] ?? revision) === revision;
      if (drawn || (first && this.acted(s, place.rows))) { seen[s.id] ??= revision; }
      if (!drawn && first && this.acted(s, place.rows)) { lines.push(line); }
    }
    return { question: lines.length ? { ...question, told: this.with(told, lines) } : question,
      things: { place: at.place, at: seen } };
  }
  // Whether a row of the page is one of the thing's.
  private static acted(s: SceneSubject, rows: readonly Choice[]): boolean {
    const own = Attending.all(s.choices), ids = new Set(own.map(c => c.id));
    const acts = new Set(own.flatMap(c => c.command ?? []));
    return rows.some(r => ids.has(r.id) || (!!r.drawnAs && ids.has(r.drawnAs)) || (!!r.command && acts.has(r.command)));
  }
  // What the page says as it is drawn, less what is kept for a deliberate look.
  private static words(told: readonly ToldPart[]): string {
    return told.flatMap(p => p.kind === 'setting' ? p.look ? [] : [...p.lines, ...p.presence]
      : p.kind === 'happened' ? p.lines.map(l => l.text) : 'lines' in p ? p.lines : 'text' in p ? [p.text] : [])
      .map(t => Typography.curl(t)).join(' ');
  }
  // After the place and what came of what was done, before what pulls next and what an act chosen asks.
  private static with(told: readonly ToldPart[], lines: string[]): ToldPart[] {
    const last = told.findIndex(p => p.kind === 'next' || p.kind === 'asked'), at = last < 0 ? told.length : last;
    // Said here, it is not said again where the place is looked about.
    const parts = told.map(p => p.kind === 'setting'
      ? { ...p, held: p.held.map(h => lines.reduce((rest, l) => rest.replace(l, ''), Typography.curl(h)).trim())
        .filter(Boolean) } : p);
    return [...parts.slice(0, at), { kind: 'presence', lines }, ...parts.slice(at)];
  }
}

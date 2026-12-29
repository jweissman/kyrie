import { PlaceQuestion, type PlaceAsked } from '../frame/place-question';
import { OnwardRows } from '../frame/onward-rows';
import { ThingsRow } from '../frame/things-row';
import { TimeRow } from '../frame/time-row';
import type { PlaySession } from '../session/play-session';
import type { Question } from '../frame/talk-question';
import type { Listed, Offered } from './terminal';
import { SpeechOwed } from '../presentation/speech-owed';
import { TerminalMarks } from './terminal-marks';
import { TerminalColour, type Depth } from './terminal-colour';

// The place's page as the terminal draws it (OR-1494: one projection): the page's rows, from the same question the
// page and the runner read (PlaceQuestion), each as the turn lists its act and marked as the question marks it; what
// the turn would have led with beside it in the rest, every act under all; Something else… typed as next, Back as back.
export class TerminalPlace {
  static offered(place: PlaceAsked, byId: Map<string, Listed>, at: { all: Listed[]; shown: Listed[] }):
    Offered | undefined {
    // The first page's four are the glance's, the turn's own already (test/one-projection): Something else…
    // beside them.
    // Something else… marked as the page marks it: the fold of what the pages hold out of view.
    const turn = PlaceQuestion.next(place), next = turn && { ...turn, leaves: place.marks[PlaceQuestion.more] ?? [] };
    // The way back and the person lens (OR-8198), out of the rows, offered as back and you.
    const prior = PlaceQuestion.previous(place), lens = PlaceQuestion.personal(place);
    const back = prior && { ...prior, leaves: place.marks[place.back!.id] ?? [] };
    const self = lens && { ...lens, at: place.page.at, of: place.page.of,
      leaves: place.marks[PlaceQuestion.person] ?? [] };
    const lensed = { ...back ? { back } : {}, ...self ? { self } : {} };
    // Asking the one who last spoke to go on, after the four, as the page draws it (SpeechOwed).
    const asking = place.rows.find(r => r.id === SpeechOwed.id), owed = asking?.command
      ? [{ id: asking.command, name: asking.label, time: 0 } as Listed] : [];
    // Beside the page shown, what the question's other pages hold (PlaceQuestion.others), as the page reaches it by
    // Something else… and the runner lists it: none of the terminal's own.
    if (!place.page.at) {
      // The first page's own rows past the turn's few (where all of the place's fit on it: OR-8198 put the person
      // lens's apart), then the other pages'.
      const few = new Set([...at.shown, ...owed].map(c => c.id));
      // A row the turn shows already by its id (a thing's look, asked by focus:ask: OR-8669) is that row, not another;
      // nor is a row that asks how long (TimeRow), which way (OnwardRows) or what else to do (ThingsRow) one beside the
      // waits, the ways and the acts themselves, which are listed with the rest.
      const here = PlaceQuestion.paged(place).filter(r => ![TimeRow.id, OnwardRows.id, ThingsRow.id].includes(r.id))
        .flatMap(r => few.has(r.command) || few.has(r.id) ? []
          : [byId.get(r.command) ?? { id: r.command, name: r.label, time: 0 } as Listed]);
      const rest = [...here, ...TerminalPlace.others(place, byId, [...at.shown, ...owed, ...here])];
      return (next || owed.length || back || self) && at.shown.length ? { all: at.all, first: [...at.shown, ...owed],
        ...rest.length ? { rest } : {}, more: at.all.length - at.shown.length, ...next ? { next } : {}, ...lensed }
        : undefined;
    }
    // Each marked by the leaves the question holds for it, as the page folds them.
    const first = PlaceQuestion.paged(place).map(r => ({ ...byId.get(r.command) ?? { id: r.command, name: r.label,
      time: 0 }, leaves: place.marks[r.id] ?? [], gilded: true, ...r.spent ? { spent: true } : {} }) as Listed);
    // A page of things looked at alone (each opened by the page, listed under all) still turns: its Back and next.
    if (!first.length && !next && !back && !self) { return undefined; }
    const on = new Set(first.map(c => c.id)), shown = at.shown.filter(c => !on.has(c.id));
    const rest = [...shown, ...TerminalPlace.others(place, byId, [...first, ...shown])];
    // The engine's headings over the rows they stand before (PlaceQuestion.headings, OR-8080), as the page draws them;
    // and an opener's focus asked in place of the four, read out over its rows (OR-1301).
    const headings = PlaceQuestion.headings(place)
      .map(h => ({ label: h.label, at: first.findIndex(c => c.id === h.before) })).filter(h => h.at >= 0);
    return { all: at.all, first, rest, more: at.all.length - first.length, ...next ? { next } : {},
      ...lensed, ...headings.length ? { headings } : {}, ...place.says ? { says: place.says } : {} };
  }
  // The row the light rests on as the page comes (PlaceAsked.lit), by the id the turn lists it by, where it is one of
  // the few: what the picker's cursor stands on before the player has moved it.
  static lit(place: PlaceAsked | undefined, first: readonly Listed[]): string | undefined {
    const row = place?.rows.find(r => r.id === place.lit);
    return row && first.find(c => c.id === row.command || c.id === row.id)?.id;
  }
  // The question's other pages' rows, each as the turn lists its act, but those listed already.
  private static others(place: PlaceAsked, byId: Map<string, Listed>, listed: Listed[]): Listed[] {
    const had = new Set(listed.map(c => c.id));
    return PlaceQuestion.others(place).flatMap(r => had.has(r.command) || had.has(r.id) ? []
      : [byId.get(r.command) ?? { id: r.command, name: r.label, time: 0 } as Listed]);
  }
  // typed: the word that turns it (next, back).
  static said(next: NonNullable<Offered['next']>, depth: Depth = 'none', typed = 'next'): string {
    const line = typed === 'next' ? `(${next.label} ${next.at + 1} of ${next.of}: next)` : `(${next.label}: ${typed})`;
    const mark = TerminalMarks.mark(next);
    if (depth === 'none') { return mark?.said.length && !mark.faint ? `${line}  [${mark.said.join(', ')}]` : line; }
    return mark?.tone ? `${TerminalColour.pip(mark, { depth, unicode: true })}   ${line}` : line;
  }
  // The place's next page, as the page's Something else… turns it, or the way back, as the compass's back icon does,
  // or the person lens's page (you): no time.
  static async next(session: PlaySession, answer: string, turn: { current?: { question?: Question } }):
    Promise<boolean> {
    const place = ['next', 'back', 'you'].includes(answer) ? turn.current?.question?.place : undefined;
    const next = place && (answer === 'next' ? PlaceQuestion.next(place) : answer === 'back'
      ? PlaceQuestion.previous(place) : PlaceQuestion.personal(place));
    if (!next) { return false; }
    await session.command({ key: next.command, quiet: true });
    turn.current = undefined;
    return true;
  }
}

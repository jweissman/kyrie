import type { Choice } from '../presentation/choice-list';
import type { Focus } from '../session/focus';
import { Focusing } from '../session/focus';
import type { Moment, Told } from '../presentation/prologue';

// A new game's opening, asked page by page by the engine (OR-2412): the page of it up, from the session's focus (each
// beat, then whoever is met on the road, then what came of the answer), and its rows, each with its command, which
// every client draws and sends as they are: on a beat, its one way on (the engine's words, Told.on) to the next page
// (focus:opening:<n>), or on the last page read into the place (focus:place); at the meeting, its answers, acts of the
// world. A client keeps no count of its own (the painted page's AppState.prologue had been it, the Spectrum read it).
// last: the beat after which nothing more is read (no one met on the road).
// meeting: a moment of the life's forming, its question and answers (Told.moments); after: what came of the answer,
// gone on from to the next moment (next), or into the place.
export type OpeningPage = { kind: 'beat'; at: number; last: boolean } | { kind: 'meeting'; moment: Moment }
  | { kind: 'after'; next?: number };
export interface OpeningAsked { told: Told; page: OpeningPage; rows: Choice[] }
export class OpeningQuestion {
  static of(focus: Extract<Focus, { kind: 'opening' }>): OpeningAsked {
    const { told } = focus, page = this.page(focus);
    if (page.kind === 'meeting') {
      return { told, page, rows: page.moment.choices.map(c => ({ id: c.command, label: c.label, tone: 'person' as const,
        command: c.command })) };
    }
    const next = page.kind === 'beat' ? (page.last ? undefined : page.at + 1) : page.next;
    return { told, page, rows: [{ id: told.on.id, label: told.on.label, tone: 'way', command: next === undefined
      ? `${Focusing.prefix}place` : `${Focusing.prefix}opening:${next}` }] };
  }
  static page(focus: Extract<Focus, { kind: 'opening' }>): OpeningPage {
    const { told, page: at, answered } = focus, n = told.beats.length, moments = told.moments ?? [];
    const end = n + moments.length;
    if (answered) { return at + 1 < end ? { kind: 'after', next: at + 1 } : { kind: 'after' }; }
    if (at < n) { return { kind: 'beat', at, last: at === n - 1 && !moments.length }; }
    return at < end ? { kind: 'meeting', moment: moments[at - n]! } : { kind: 'after' };
  }
}

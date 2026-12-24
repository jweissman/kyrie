import type { Choice } from '../presentation/choice-list';
import type { Focus } from '../session/focus';
import { Focusing } from '../session/focus';
import type { ExchangeLine } from '../presentation/narrator';
import type { Told } from '../presentation/prologue';

// A new game's opening, asked page by page by the engine (OR-2412): the page of it up, from the session's focus (each
// beat, then whoever is met on the road, then what came of the answer), and its rows, each with its command, which
// every client draws and sends as they are: on a beat, its one way on (the engine's words, Told.on) to the next page
// (focus:opening:<n>), or on the last page read into the place (focus:place); at the meeting, its answers, acts of the
// world. A client keeps no count of its own (the painted page's AppState.prologue had been it, the Spectrum read it).
// last: the beat after which nothing more is read (no one met on the road).
export type OpeningPage = { kind: 'beat'; at: number; last: boolean } | { kind: 'meeting' } | { kind: 'after' };
export interface OpeningAsked { told: Told; page: OpeningPage; rows: Choice[] }
export class OpeningQuestion {
  static of(focus: Extract<Focus, { kind: 'opening' }>): OpeningAsked {
    const { told } = focus, page = this.page(focus);
    return { told, page, rows: page.kind === 'meeting' ? told.meeting!.choices.map(c => ({ id: c.command,
      label: c.label, tone: 'person' as const, command: c.command }))
      : [{ id: told.on.id, label: told.on.label, tone: 'way', command: page.kind === 'beat' && !page.last
        ? `${Focusing.prefix}opening:${page.at + 1}` : `${Focusing.prefix}place` }] };
  }
  static page(focus: Extract<Focus, { kind: 'opening' }>): OpeningPage {
    const { told, page: at, answered } = focus, n = told.beats.length;
    if (answered) { return { kind: 'after' }; }
    if (at < n) { return { kind: 'beat', at, last: at === n - 1 && !told.meeting }; }
    return told.meeting && at === n ? { kind: 'meeting' } : { kind: 'after' };
  }
  // What came of the answer, as every client tells it: the act's own telling, never a die, nor the state it left told
  // after it; and where it came to a fight, which had its own pages, what the world says of it alone (OR-11152: every
  // blow told again, a paragraph each, had put the way on under a laptop's window, 739 px down in 650).
  static came(lines: readonly ExchangeLine[]): ExchangeLine[] {
    const told = lines.some(l => l.kind === 'telling' || l.kind === 'speech');
    const said = lines.filter(l => l.kind !== 'roll' && !(told && l.kind === 'change'));
    const after = lines.some(l => l.concluded) ? said.filter(l => l.kind !== 'fight') : said;
    return after.length ? after : said.filter(l => l.kind !== 'fight' || l.concluded);
  }
}

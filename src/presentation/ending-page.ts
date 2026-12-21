import type { Frame } from '../creation/protocol';
import type { PageRow } from '../creation/opening-pages';

// The end of a life as an engine page (OR-2416), for every client to draw alike: how it ended (the obituary's title
// and lines), who they were (the name made at creation, their people and calling, how far they had come), what they
// did there, who fell with them, and the two things that can be done (begin again in this country where it remembers
// them, back to the title), each row's act the engine's (PageAct, OR-2410). The painted page had drawn it as its own
// (BookStage.Ending, its rows its own) and the Spectrum had left it to the painted page.
export interface Ending {
  title: string; who: string; what?: string; lines: string[]; did: string[]; fellows?: string; rows: PageRow[];
}
export class EndingPage {
  static readonly againLabel = 'Begin again in this country';
  static readonly again = 'again';
  static readonly title = 'new';
  static of(frame: Pick<Frame, 'ending' | 'screen'>): Ending {
    const ending = frame.ending ?? { title: 'No one is left standing', lines: [] };
    const screen = frame.screen, you = screen.party[0], others = screen.party.slice(1);
    return { title: ending.title, who: you?.name ?? 'You', ...you ? { what: `${you.line}, level ${you.level}` } : {},
      lines: ending.lines, did: [...screen.done ?? [], ...(screen.deeds ?? []).map(d => d.text)],
      ...others.length ? { fellows: `With you: ${others.map(o => `${o.name}, ${o.line}`).join('; ')}.` } : {},
      rows: [...ending.memorial ? [{ id: this.again, label: this.againLabel,
        act: { kind: 'again' } as const }] : [], { id: this.title, label: 'Back to the title', act: { kind: 'title' } }] };
  }
}

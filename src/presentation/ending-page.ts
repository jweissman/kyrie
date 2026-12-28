import type { Frame } from '../creation/protocol';
import type { PageRow } from '../creation/opening-pages';
import { ToldLines } from './told-lines';
import { Typography } from './typography';

// The end of a life as an engine page (OR-2416), for every client to draw alike: how it ended (the obituary's title
// and lines), who they were (the name made at creation, their people and calling, how far they had come), what they
// did there, who fell with them, and the two things that can be done (begin again in this country where it remembers
// them, back to the title), each row's act the engine's (PageAct, OR-2410). The painted page had drawn it as its own
// (BookStage.Ending, its rows its own) and the Spectrum had left it to the painted page.
// Where the story came to an ending of its own, what its last step told is told first: the page turning to the end had
// dropped it (the reeve signing the peace, and the bell over the river). Never over a company none of whom is left
// standing: how they fell is the ending's to say, and what the act came to is the log's ("The company can no longer
// act. Injuries and deaths remain" had headed it).
export interface Ending {
  title: string; who: string; what?: string; lines: string[]; did: string[]; fellows?: string; rows: PageRow[];
}
export class EndingPage {
  static readonly againLabel = 'Begin again in this country';
  static readonly again = 'again';
  static readonly title = 'new';
  static of(frame: Pick<Frame, 'ending' | 'screen'> & Partial<Pick<Frame, 'leaf'>>): Ending {
    const ending = frame.ending ?? { title: 'No one is left standing', lines: [] };
    const screen = frame.screen, you = screen.party[0], others = screen.party.slice(1);
    return { title: ending.title, who: you?.name ?? 'You', ...you ? { what: `${you.line}, level ${you.level}` } : {},
      lines: [...screen.party.some(m => m.hp > 0) ? this.last(frame, ending.lines) : [], ...ending.lines],
      did: [...new Set([...screen.done ?? [], ...(screen.deeds ?? []).map(d => d.text)])],
      ...others.length ? { fellows: `With you: ${others.map(o => `${o.name}, ${o.line}`).join('; ')}.` } : {},
      rows: [...ending.memorial ? [{ id: this.again, label: this.againLabel,
        act: { kind: 'again' } as const }] : [], { id: this.title, label: 'Back to the title', act: { kind: 'title' } }] };
  }
  // What the last step told, less what the ending says itself.
  private static last({ leaf }: Partial<Pick<Frame, 'leaf'>>, said: readonly string[]): string[] {
    const ending = new Set(said.map(l => Typography.curl(l))), ex = leaf?.exchange;
    return ToldLines.said(ex?.lines ?? []).filter(l => l.kind !== 'fight' && !ending.has(Typography.curl(l.text)))
      .map(l => l.text);
  }
}

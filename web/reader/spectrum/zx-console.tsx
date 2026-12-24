import { createContext } from 'react';
import type { ReaderApp } from '../reader-app';
import { Stage } from '../stage/stage';
import { ZxSky } from './zx-sky';

// The KYR console (the owner, 29 November, late: "I think maybe the spectrum is the default look and we start
// thematizing the virtual console a bit more"): the machine the Spectrum's dress is drawn on, ours and never
// Sinclair's: its maker's name and its ROM's line (Options' foot). It no longer boots before the title: the studio's
// stab, the prismatic wizard, is the one stab of both clients (the owner, 30 November, night; OR-4851). No border
// stands about its screen (the owner, 1 December: the mood's border had taken from the painting, "thought we were
// getting rid of it"); and its bottom row is its status line: the machine, the page, the hour.
// said: the mark's words to a reader; holds: something new in what it unfolds.
export interface ZxAsideMark { said: string; go: () => void; holds?: true }
export class ZxConsole {
  static readonly maker = 'KYR STUDIOS';
  static readonly rom = '© 2026 KYR STUDIOS';
  // The status line's words for the screen drawn under it (Spectrum.View provides them).
  static readonly Line = createContext('');
  // The way to the party's aside (DR-382): the engine's quiet mark (OpeningPages.mark), drawn at the console line's
  // right, by the diamond, on every page of play.
  static readonly Aside = createContext<ZxAsideMark | undefined>(undefined);
  // The status line's words: the page, and the hour where play has one (the machine's name was dropped for the room:
  // the owner, 29 November), and the air's first word as the engine says it (Frame.atmosphere's words: the weather,
  // else the light: RAIN, NIGHT), so that what moves is said as well as drawn (and said alone where it is still, under
  // reduced motion); one word, so that the line keeps to a phone's width (STORM NIGHT had run past it at 390).
  static status(app: ReaderApp, template: string): string {
    const s = app.state;
    const clock = s.phase === 'play' ? s.frame?.screen.clock : undefined;
    const page = s.phase === 'play' ? s.frame && Stage.prologue(app) ? 'OPENING' : template.toUpperCase()
      : ZxConsole.pages[s.phase] ?? s.phase.toUpperCase();
    const air = ZxSky.of(app)?.words[0];
    return [page, ...clock ? [clock.toUpperCase()] : [], ...air ? [air.toUpperCase()] : []].join('  ');
  }
  static readonly pages: Record<string, string> = { title: 'READY', begin: 'NEW GAME', options: 'OPTIONS',
    company: 'A NEW LIFE', loading: 'LOADING', closed: 'STOPPED' };
}

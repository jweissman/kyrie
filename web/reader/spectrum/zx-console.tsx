import { createContext, useEffect, useState } from 'react';
import type { ReaderApp } from '../reader-app';
import { Stage } from '../stage/stage';
import { ZxSky } from './zx-sky';

// The KYR console (the owner, 29 November, late: "I think maybe the spectrum is the default look and we start
// thematizing the virtual console a bit more"): the machine the Spectrum's dress is drawn on, ours and never
// Sinclair's. It boots once a visit, its screen first dark and then lit, its maker's name on it and its ROM's line at
// the foot; its border is one steady colour for the mood of the page (the title's blue, the making of a life's
// magenta, the dark's black, a fight's red...), set once a page and never flashing or striped (AGENTS.md: nothing
// flashes); and its bottom row is its status line: the machine, the page, the hour.
export type ZxBorder = 'black' | 'blue' | 'red' | 'magenta' | 'green' | 'cyan' | 'yellow' | 'white';
export class ZxConsole {
  static readonly maker = 'KYR STUDIOS';
  static readonly rom = '© 2026 KYR STUDIOS';
  // The status line's words for the screen drawn under it (Spectrum.View provides them).
  static readonly Line = createContext('');
  // Booted this visit (never in a page drawn as markup alone, a spec's).
  static booted = typeof window === 'undefined';
  // The border for the page now: the title and Options blue, the making of a life magenta, the wait and the opening
  // the dark's black; in play, a fight red, a talk cyan, a trade yellow, the character white, else the place: dark or
  // below ground black, under a roof blue, in the open green.
  static border(app: ReaderApp, template: string, colour?: string): ZxBorder {
    const s = app.state;
    if (s.phase !== 'play') { return s.phase === 'company' ? 'magenta' : s.phase === 'loading' ? 'black' : 'blue'; }
    if (!s.frame || Stage.prologue(app)) { return 'black'; }
    const by: Record<string, ZxBorder> = { fight: 'red', talk: 'cyan', trade: 'yellow', book: 'white' };
    if (by[template]) { return by[template]; }
    if (colour === 'border') { return ZxConsole.moment(app) ?? ZxConsole.placed(s.frame.screen); }
    return ZxConsole.placed(s.frame.screen);
  }
  // The border answering the moment (ZxColour's border, OR-3051), as the real machine's answered a game's mood: a
  // company badly hurt red, the dark black, dusk magenta, night blue, rain, a storm or fog cyan; none where the moment
  // says nothing more than the place.
  static moment(app: ReaderApp): ZxBorder | undefined {
    const screen = app.state.frame?.screen, air = ZxSky.of(app);
    if (screen?.party.some(m => m.hp > 0 && m.hp <= m.maxHp / 3)) { return 'red'; }
    if (!air) { return undefined; }
    if (air.light === 'pitch') { return 'black'; }
    if (air.light === 'dusk') { return 'magenta'; }
    if (air.light === 'night') { return 'blue'; }
    return air.sky === 'open' && air.weather !== 'clear' && air.weather !== 'snow' ? 'cyan' : undefined;
  }
  // The border for the place: dark or below ground black, under a roof blue, in the open green.
  static placed(screen: { dark?: boolean; place: { underground?: boolean; depth?: number; indoors?: boolean } }): ZxBorder {
    const place = screen.place;
    return screen.dark || place.underground || place.depth ? 'black' : place.indoors ? 'blue' : 'green';
  }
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
  // The boot: the screen dark a moment, then lit, the maker's name and the ROM's line; any key or touch, or its time,
  // goes on to the title. Two steady states, never a flash.
  static Boot({ done }: { done: () => void }) {
    const [lit, light] = useState(false);
    useEffect(() => {
      const on = setTimeout(() => light(true), 400), off = setTimeout(done, 2200);
      addEventListener('keydown', done, { once: true }); addEventListener('pointerdown', done, { once: true });
      return () => {
        clearTimeout(on); clearTimeout(off); removeEventListener('keydown', done); removeEventListener('pointerdown', done);
      };
    }, [done]);
    return <div className="zx-app zx-boot" data-border={lit ? 'blue' : 'black'} data-render="spectrum">
      <div className="zx" id="page" data-template="boot" data-page="boot">
        {lit && <p className="zx-maker">{ZxConsole.maker}</p>}
        {lit && <p className="zx-rom">{ZxConsole.rom}</p>}
      </div>
    </div>;
  }
}

import { createContext, useEffect, useState } from 'react';
import type { ReaderApp } from '../reader-app';
import { Stage } from '../stage/stage';
import { ZxSky } from './zx-sky';
import { ZxSprite } from './zx-sprite';
import { FigureMark } from '../../../src/presentation/figure-mark';
import { Identity } from '../../../src/presentation/identity';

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
  // The way out of play (OR-4480): the engine's quiet mark (OpeningPages.mark), drawn at the console line's right, by
  // the diamond, on every page of play; none before it.
  static readonly Game = createContext<{ label: string; said?: string; go: () => void } | undefined>(undefined);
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
    company: 'A NEW LIFE', loading: 'LOADING', closed: 'STOPPED',
    game: 'PAUSED' };
  // The boot, the studio's stab in the Spectrum's own (the owner, 29 November: "We should recreate the studio stabs";
  // OR-3056): mono's stab (Ident) drawn as the machine would draw it, by whole cells and steady colours. The screen
  // dark a moment; the Atlas's indicator rising from its foot a cell at a time, a band of each of the Atlas's five
  // tones in the Spectrum's BRIGHT colours; at its tip the diamond, its facets lit one after another; the studio's
  // name typed beneath, a letter a beat; then the studio's mark gone to black and the game's figure (Identity.figure,
  // two colours: ZxSprite) and its name; then the title. Every step a whole state held, nothing flashing or blinking;
  // any key or touch, or its time, goes on; never drawn under reduced motion (as mono's stab is never shown then).
  static readonly beats = { dark: 300, band: 110, facet: 90, letter: 45, hold: 500, game: 1100 };
  static readonly bands = ['gold', 'red', 'green', 'blue', 'violet'] as const;
  // The stab's step at a time since it began (milliseconds): how many bands risen, facets lit and letters typed, and
  // whether the game's own is up, or the stab done.
  static step(ms: number): { bands: number; facets: number; letters: number; game: boolean; done: boolean } {
    const b = ZxConsole.beats, risen = b.dark + ZxConsole.bands.length * b.band, lit = risen + 4 * b.facet;
    const typed = lit + ZxConsole.maker.length * b.letter, gone = typed + b.hold;
    return { bands: Math.max(0, Math.min(ZxConsole.bands.length, Math.floor((ms - b.dark) / b.band) + 1)),
      facets: Math.max(0, Math.min(4, Math.floor((ms - risen) / b.facet) + 1)),
      letters: Math.max(0, Math.min(ZxConsole.maker.length, Math.floor((ms - lit) / b.letter) + 1)),
      game: ms >= gone, done: ms >= gone + b.game };
  }
  static Boot({ done }: { done: () => void }) {
    const [ms, tick] = useState(0);
    useEffect(() => {
      if (ZxSky.still()) { done(); return; }
      const began = performance.now(), each = setInterval(() => tick(performance.now() - began), 40);
      addEventListener('keydown', done, { once: true }); addEventListener('pointerdown', done, { once: true });
      return () => { clearInterval(each); removeEventListener('keydown', done); removeEventListener('pointerdown', done); };
    }, [done]);
    const at = ZxConsole.step(ms);
    useEffect(() => { if (at.done) { done(); } }, [at.done, done]);
    return <div className="zx-app zx-boot" data-border={at.bands ? 'blue' : 'black'} data-render="spectrum">
      <div className="zx" id="page" data-template="boot" data-page="boot" data-stab={at.game ? 'game' : 'studio'}>
        {!at.game ? <div className="zx-stab ident">
          <span className="zx-stab-tip" aria-hidden="true">{[0, 1, 2, 3].map(i => <i key={i}
            className={`zx-facet${i < at.facets ? ` tone-${ZxConsole.bands[i]}` : ''}`} />)}</span>
          <span className="zx-stab-upright" aria-hidden="true">{[...ZxConsole.bands].reverse().map((t, i) => <i key={t}
            className={`zx-band${ZxConsole.bands.length - 1 - i < at.bands ? ` tone-${t}` : ''}`} />)}</span>
          <p className="zx-maker">{ZxConsole.maker.slice(0, at.letters)}</p>
        </div> : <div className="zx-stab">
          <ZxSprite.View src={FigureMark.src(Identity.figure.sheet)} by="light" size={[32, 32]} className="zx-stab-figure"
            cut={{ x: 0, y: FigureMark.cell * Identity.figure.at, w: FigureMark.cell, h: FigureMark.cell }} inverse={false} />
          <p className="zx-maker">{Identity.game}</p>
        </div>}
        <p className="zx-rom">{ZxConsole.rom}</p>
      </div>
    </div>;
  }
}

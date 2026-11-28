import type { CSSProperties } from 'react';
import { Identity } from '../../src/presentation/identity';
import type { Figure } from '../../src/creation/protocol';
import { Figures } from './creation/figures';

// The studio's mark, then the game's, once a session before the title, a few seconds long, while the engine makes its
// start behind them (OpeningPages.stabbed: shown only where there is that start to make). Kyr's own first (the owner,
// 28 November, evening: "'kyr studios' -> kyr console lights up, does basic startup (existing big atlas indicator icon,
// maybe restyled a bit or intensified)"): the Atlas's indicator, the small upright line that marks an opportunity at
// the left of an act's row, drawn once in heroic size, rising from its foot, the five tones of the Atlas flowing slowly
// through it in one OKLab gradient (the owner, 26 November), sparks struck from its tip as it rises (OR-1804); and at its
// tip the console, the Atlas's diamond, its four facets lit one after another in the tones and its light coming up,
// as the studio's name comes up beneath. Then the game's own, tiny (the owner: "then the wizard from these icons … in
// prismatic colors and 'Westernesse' below it, plain white"): the mage's figure (Identity.figure) in the five tones,
// and the game's name under it; and all of it goes out to black. Every part moves by its opacity and its transform
// alone, which the browser's compositor plays without the page's thread: the page's script is read beneath it (the
// long task of its first second), and nothing of the mark waits on it. Its colours move within it; nothing flashes or
// blinks (OR-507). Any key or touch ends it (TitlePage.useBeat). One who asks for less motion is never shown it
// (TitlePage.first, SiteBuild.early). The seven towers it had been (OR-528) remain the title's emblem (Ident.Glyph).
export class Ident {
  // Every tone of the Atlas, in its precedence (GRAMMAR.md: gold, red, green, blue, violet), as the stylesheet draws
  // them through the indicator (frame.css); no tone is written as a colour here.
  static readonly tones = ['gold', 'red', 'green', 'blue', 'violet'] as const;
  // When each part begins, in milliseconds from the first frame: the indicator's rise, the console's first facet lit
  // (each next a little after), the studio's name, the studio's mark going out, and the game's figure and name.
  static readonly at = { rise: 100, console: 650, name: 700, gone: 1900, figure: 2150, game: 2300 };
  // How long the rise takes, and each facet after the last.
  static readonly rising = 800;
  static readonly facet = 100;
  // Held a little once whole, and gone (the owner, 16 November: startup had seemed to take forever; it was 3.7 s, then
  // 2.8 s for the studio's mark alone, and a second more for the game's).
  static readonly length = 3900;
  // The sparks struck from the indicator's tip as it rises (the owner, 27 November: "Studio stab could be more
  // interesting"; OR-1804): each where the tip has risen to when it is struck (near the rise's easing, as a share of
  // its height), thrown up and aside into the dark and gone, the first of the title's embers. Every one is out before the
  // studio's mark goes (Ident.at.gone), so that the game's comes up on the dark; in no colour, once.
  static readonly sparks = Array.from({ length: 9 }, (_, i) => {
    const at = 160 + i * 75, risen = Math.min(1, (at - Ident.at.rise) / Ident.rising);
    return { at, height: Math.round((1 - (1 - risen) ** 4.5) * 100), lasts: 520 + (i % 3) * 100,
      dx: (i % 2 ? 1 : -1) * (22 + (i * 13) % 36), dy: -(60 + (i * 23) % 70), size: 3 + (i % 2) };
  });
  static View({ studio, game = Identity.game, figure = Identity.figure }: { studio: string; game?: string;
    figure?: Figure }) {
    const delay = (ms: number): CSSProperties => ({ animationDelay: `${ms}ms` });
    return (
      <div className="ident" style={{ animationDuration: `${Ident.length}ms` }}>
        <div className="stab stab-studio" style={delay(Ident.at.gone)}>
          <span className="stand" aria-hidden="true">
            <span className="upright" style={delay(Ident.at.rise)}><span className="indicator" /></span>
            <span className="indicator-console">
              {Ident.tones.slice(0, 4).map((t, i) => <i key={t} className="facet"
                style={{ ...delay(Ident.at.console + i * Ident.facet), '--facet': `var(--tone-${t})` } as CSSProperties} />)}
              <i className="console-light" style={delay(Ident.at.console + 4 * Ident.facet)} />
            </span>
            {Ident.sparks.map((x, i) => <i key={i} className="spark" style={{ '--sh': `${x.height}%`, '--sd': `${x.at}ms`,
              '--st': `${x.lasts}ms`, '--sx': `${x.dx}px`, '--sy': `${x.dy}px`, '--ss': `${x.size}px` } as CSSProperties} />)}
          </span>
          <p className="studio" style={delay(Ident.at.name)}>{studio}</p>
        </div>
        <div className="stab stab-game">
          <span className="game-figure" style={delay(Ident.at.figure)}>
            <Figures.View figure={figure} className="figure" fill={`url(#${Ident.prism})`} apart="ident"
              defs={<linearGradient id={Ident.prism} x1="0" y1="0" x2="1" y2="1">
                {Ident.tones.map((t, i) => <stop key={t} offset={i / (Ident.tones.length - 1)}
                  style={{ stopColor: `var(--tone-${t})` }} />)}</linearGradient>} /></span>
          <p className="game" style={delay(Ident.at.game)}>{game}</p>
        </div>
      </div>
    );
  }
  // The game's figure's prism, by its id on the page.
  static readonly prism = 'ident-prism';
  // The mark's emblem, small, beside the game's name on the title (OR-529): the tallest tower and its light, the star
  // (or its lamp, for a studio of lamps), so that the studio's mark and the title share one figure. In the ink of the
  // words beside it: on the title the Atlas's colours mean an opportunity and nothing else, so its light is uncoloured.
  static Glyph({ studio }: { studio: string }) {
    const lamp = Identity.seventh(studio) === 'lamp';
    return <svg className="mark-glyph" viewBox="0 0 14 28" aria-hidden="true" focusable="false">
      <line x1={7} x2={7} y1={27} y2={lamp ? 9 : 14} />
      {lamp ? <circle cx={7} cy={9} r={2} /> : <path d={Ident.star(7, 0, .5)} />}
    </svg>;
  }
  // The seventh light as a four-pointed star, its top point at (x, y), at a scale of the mark's (1: the mark's own).
  static star(x: number, y: number, k: number): string {
    const n = (v: number) => +(v * k).toFixed(2);
    return `M${x} ${y} l${n(3)} ${n(9)} l${n(9)} ${n(3)} l${n(-9)} ${n(3)} l${n(-3)} ${n(9)} l${n(-3)} ${n(-9)} l${n(-9)} ${n(-3)}`
      + ` l${n(9)} ${n(-3)} z`;
  }
}

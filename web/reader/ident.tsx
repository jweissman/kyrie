import type { CSSProperties } from 'react';
import { Identity } from '../../src/presentation/identity';
import type { Figure } from '../../src/creation/protocol';
import { Figures } from './creation/figures';

// The studio's stab: the prismatic wizard alone (the owner's play, 30 November: "The wizard is aces; we should make that
// the entire studio stab (Westernesse guy, maybe some juice around some of it)"; OR-4851). Once a session before the
// title, a few seconds long, while the engine makes its start behind it (OpeningPages.stabbed: shown only where there
// is that start to make), in both clients alike: the page draws it before its script (SiteBuild.mark). The mage's
// figure (Identity.figure) comes up slowly out of the dark in the Atlas's five tones, the game's name under it in plain
// white; while it stands its prism turns, slowly, its tones passing through it from one corner to the next (the juice:
// a slow light, a shimmer, never a flash, OR-507); then all of it goes out, and the dark holds a moment before the
// title is cut to (no fade of the title up from the stab: the owner, 30 November, night, "fine to fade the painting
// from black"). The Kyr studio's indicator and console (OR-2253) and the Spectrum's boot (OR-3056) are gone with it.
// Every part moves by its opacity and its transform alone, which the browser's compositor plays without the page's
// thread: the page's script is read beneath it (the long task of its first second), and nothing of the stab waits on
// it. The prism turns by layers of the one figure, each filled by the gradient a step further round, crossed by their
// opacity alone. Any key or touch ends it (TitlePage.useBeat). One who asks for less motion is never shown it.
export class Ident {
  // Every tone of the Atlas, in its precedence (GRAMMAR.md: gold, red, green, blue, violet), as the stylesheet draws
  // them through the indicator (frame.css); no tone is written as a colour here.
  static readonly tones = ['gold', 'red', 'green', 'blue', 'violet'] as const;
  // When each part begins, in milliseconds from the first frame: the figure rising out of the dark, the name under
  // it, the prism's turns, and everything going out.
  static readonly at = { figure: 150, game: 700, turn: 1300, gone: 2900 };
  // How long the figure takes to come up, and each turn of the prism (one layer coming up over the last).
  static readonly rising = 1100;
  static readonly turning = 700;
  // The whole, the dark held a moment after it goes out (the owner, 16 November: startup had seemed to take forever;
  // it was 3.7 s for the two marks; the one is shorter).
  static readonly length = 3500;
  // The prism's directions, one a layer: the gradient's start and end on the figure's square, a quarter turn and more
  // round from the first, so that the tones pass through it from its top left round to its top right.
  static readonly turns: readonly [number, number, number, number][] = [[0, 0, 1, 1], [0, .5, 1, .5], [0, 1, 1, 0]];
  static View({ game = Identity.game, figure = Identity.figure }: { game?: string; figure?: Figure }) {
    const delay = (ms: number): CSSProperties => ({ animationDelay: `${ms}ms` });
    return (
      <div className="ident" style={{ animationDuration: `${Ident.length}ms` }}>
        <div className="stab stab-game" style={delay(Ident.at.gone)}>
          <span className="game-figure" style={delay(Ident.at.figure)}>
            {Ident.turns.map(([x1, y1, x2, y2], i) => <span key={i} className="prism" data-turn={i}
              {...i ? { style: delay(Ident.at.turn + (i - 1) * Ident.turning) } : {}}>
              <Figures.View figure={figure} size="whole" className="figure" fill={`url(#${Ident.prism}-${i})`}
                apart={`ident-${i}`} defs={<linearGradient id={`${Ident.prism}-${i}`} x1={x1} y1={y1} x2={x2} y2={y2}>
                  {Ident.tones.map((t, j) => <stop key={t} offset={j / (Ident.tones.length - 1)}
                    style={{ stopColor: `var(--tone-${t})` }} />)}</linearGradient>} /></span>)}
          </span>
          <p className="game" style={delay(Ident.at.game)}>{game}</p>
        </div>
      </div>
    );
  }
  // The game's figure's prism, by its id on the page (a layer's is this and its turn).
  static readonly prism = 'ident-prism';
  // The mark's emblem, small, beside the game's name on the title (OR-529): the tallest tower and its light, the star
  // (or its lamp, for a studio of lamps). In the ink of the words beside it: on the title the Atlas's colours mean an
  // opportunity and nothing else, so its light is uncoloured.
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

import type { CSSProperties } from 'react';
import { Identity } from '../../src/presentation/identity';
import { Figures } from './creation/figures';
import { IssueCover } from './issue-cover';

// The studio's stab, once a session before the title, a few seconds long, while the engine makes its start behind it
// (OpeningPages.stabbed: shown only where there is that start to make), in both clients alike: the page draws it before
// its script (SiteBuild.mark). A sequence of three (OR-12572; the owner, 27 December, of the title's plate: "some of
// those elements (rays, 'cover' styling) could go into a sequence for the studio stab"): the game's figure (30 November:
// "the wizard is aces; we should make that the entire studio stab") comes up out of the dark in the page's one ivory;
// the studio's name and the game's are struck in a ring about him, as a postmark is, turning to rest, and go out; and
// he is the figure on the cover of an issue (IssueCover), its paper about him where he stands, his rays opening, its
// name and its number struck on it. Then the title is cut to, which has the name alone.
// Every part moves by its opacity and its transform alone, which the browser's compositor plays without the page's
// thread: the page's script is read beneath it (the long task of its first second), and nothing of the stab waits on
// it. Any key or touch ends it (TitlePage.useBeat). One who asks for less motion is never shown it.
export class Ident {
  // When each part begins, in milliseconds from the first frame: the figure rising out of the dark, the ring struck
  // about him, the ring going out, the cover about him and its rays opening, and its words.
  static readonly at = { figure: 100, ring: 550, gone: 1650, cover: 1950, words: 2250 };
  // How long the figure takes to come up, and the ring to go out.
  static readonly rising = 900;
  static readonly going = 300;
  // The whole, the cover held long enough to be read (the owner, 16 November: startup had seemed to take forever; it was
  // 3.7 s for two marks).
  static readonly length = 3700;
  // The ring, in units of a 200 square: its two rules, and the circle its words stand on.
  static readonly ring = { outer: 98, inner: 74, words: 81 } as const;
  static View({ game = Identity.game, studio = Identity.studio }: { game?: string; studio?: string }) {
    const after = (ms: number): CSSProperties => ({ animationDelay: `${ms}ms` }), { outer, inner, words } = Ident.ring;
    return (
      <div className="ident" style={{ animationDuration: `${Ident.length}ms` }}>
        <div className="stab">
          <span className="game-figure" style={after(Ident.at.figure)}>
            <Figures.View figure={Identity.figure} size="whole" className="figure" apart="ident" /></span>
          <span className="ring-out" style={after(Ident.at.gone)}>
            <svg className="ring" style={after(Ident.at.ring)} viewBox="0 0 200 200" role="img"
              aria-label={`${Identity.spoken(studio)}, ${Identity.spoken(game)}`}>
              <defs><path id="ident-ring" d={Ident.circle(words)} /></defs>
              <circle className="rule heavy" cx={100} cy={100} r={outer} /><circle className="rule" cx={100} cy={100} r={inner} />
              <text transform={`rotate(${Ident.lean(studio, game)} 100 100)`}>
                <textPath href="#ident-ring" textLength={Ident.round(words)} lengthAdjust="spacing">
                  {Ident.words(studio, game)}</textPath></text>
            </svg></span>
          <span className="cover" style={after(Ident.at.cover)}>
            <IssueCover.View game={game} rays={after(Ident.at.cover)} words={after(Ident.at.words)} /></span>
        </div>
      </div>
    );
  }
  // The ring's words: the studio's name and the game's, a dot in even space after each.
  static words(studio: string, game: string): string { return `${studio} · ${game} ·\u00A0`; }
  // How far the words are turned from the circle's start, in degrees, so that the studio's name stands over the top.
  static lean(studio: string, game: string): number {
    return +(90 - studio.length / 2 / Ident.words(studio, game).length * 360).toFixed(1);
  }
  // A circle of this radius about the square's middle, begun at its left.
  private static circle(r: number): string { return `M${100 - r} 100a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0`; }
  // The words' length: the circle's own, so that they close it.
  private static round(r: number): number { return Math.round(2 * Math.PI * r); }
}

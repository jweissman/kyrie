import type { CSSProperties } from 'react';
import { Identity } from '../../src/presentation/identity';
import { Figures } from './creation/figures';

// The game's identity on its title (OR-11138, DR-399; the owner, 28 December: "a 'royal stamp' or even … an edition of
// a pulp serial of some kind ('Vol 1 | Iss 1' could be somewhere)", and of the studies, "maybe we lose the corrugated
// stamp guttering"): an engraved plate, straight-edged and without a margin, the game's own figure (Identity.figure) in
// the clear middle of its rays and the edition in its two upper corners; the name under it in lower case with its stop,
// as wide as the plate; and what the game is (OpeningPages.title's line) down the plate's left side. One ink, the
// page's own dark, on one paper, the page's own ivory: no colour here, which would mean an opportunity, and no light
// behind any of it (DR-047).
export class TitlePlate {
  // The plate as it is engraved: its size, the middle of its rays, where they begin, how many there are, and the
  // figure's side (three to a pixel of its sheet).
  static readonly plate = { w: 640, h: 216, x: 320, y: 108, clear: 90, rays: 72, figure: 192 } as const;
  // The corner kept clear of the rays for a word of the edition, and the word's own inset in it.
  static readonly corner = { w: 104, h: 42, x: 20, y: 34 } as const;
  static View({ game, line, edition }: { game: string; line?: string; edition?: readonly [string, string] }) {
    const { w, h, figure, x, y } = TitlePlate.plate, name = `${game.toLowerCase()}.`, scale = figure / 64;
    return <header className="title-plate" style={{ '--fit': TitlePlate.fit(name) } as CSSProperties}>
      <svg className="plate" viewBox={`0 0 ${w} ${h}`} aria-hidden="true" focusable="false">
        <defs><clipPath id="plate-rays"><path clipRule="evenodd" d={TitlePlate.field()} /></clipPath></defs>
        <rect className="paper" width={w} height={h} />
        <path className="rays" d={TitlePlate.rays()} clipPath="url(#plate-rays)" />
        <g className="ink" transform={`translate(${x - figure / 2} ${y - figure / 2 - 2}) scale(${scale})`}>
          <Figures.View figure={Identity.figure} size="whole" apart="plate" /></g>
        {edition && <><text className="edition" x={TitlePlate.corner.x} y={TitlePlate.corner.y}>{edition[0]}</text>
          <text className="edition" x={w - TitlePlate.corner.x} y={TitlePlate.corner.y} textAnchor="end">{edition[1]}</text></>}
      </svg>
      <h1 className="mark" aria-label={Identity.spoken(game)}><span>{name}</span></h1>
      {line && <p className="title-line">{line}</p>}
    </header>;
  }
  // How much of the plate's own size of letter a name is set at: a name longer than the game's is set smaller, so that
  // no name asked for (?name=) runs past the plate.
  static fit(name: string): number { return +Math.min(1, Identity.game.length / (name.length - 1)).toFixed(3); }
  // The rays, one path: each from the edge of the clear middle to past the plate's furthest corner.
  static rays(): string {
    const { w, x, y, clear, rays } = TitlePlate.plate;
    const at = (turn: number, r: number) => `${(x + Math.cos(turn) * r).toFixed(1)} ${(y + Math.sin(turn) * r).toFixed(1)}`;
    return Array.from({ length: rays }, (_, i) => (i + .5) / rays * 2 * Math.PI)
      .map(turn => `M${at(turn, clear)}L${at(turn, w)}`).join('');
  }
  // Where the rays are drawn: the whole plate but its two upper corners.
  private static field(): string {
    const { w, h } = TitlePlate.plate, c = TitlePlate.corner;
    return `M0 0h${w}v${h}h${-w}zM0 0h${c.w}v${c.h}h${-c.w}zM${w - c.w} 0h${c.w}v${c.h}h${-c.w}z`;
  }
}

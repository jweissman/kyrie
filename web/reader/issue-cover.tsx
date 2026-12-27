import type { CSSProperties } from 'react';
import { Identity } from '../../src/presentation/identity';
import { Figures } from './creation/figures';

// The game as an issue of a pulp serial (OR-12572; the owner, 28 December: "an edition of a pulp serial of some kind
// ('Vol 1 | Iss 1' could be somewhere)"), the last beat of the studio's stab (Ident): it had been the title's own plate
// (OR-11138) until the owner found the title "too noisy and chaotic" and asked that "some of those elements (rays,
// 'cover' styling) … go into a sequence for the studio stab". One sheet of the page's ivory, an issue's shape: its
// volume and its number over the name, the game's figure (Identity.figure) in the clear middle of his rays, and what the
// game is (Identity.line) along the foot. One ink, the page's own dark; no hue, which would mean an opportunity, and no
// light behind any of it (DR-047).
// The rays are a drawing of their own under the rest, so that they open by a transform alone, which the browser's
// compositor plays while the page's script is read beneath (see Ident).
export class IssueCover {
  // The sheet as it is drawn: its size, the middle of the rays and how clear it stands, how many they are, the figure's
  // side (three to a pixel of its sheet), the field the rays keep to, from under the name to over the foot, and the
  // size of the name's letter.
  static readonly sheet = { w: 420, h: 560, x: 210, y: 312, clear: 104, rays: 72, figure: 192, top: 126, foot: 506,
    name: 71 } as const;
  static View({ game, line = Identity.line, edition = Identity.edition, rays, words }: { game: string; line?: string;
    edition?: readonly [string, string]; rays?: CSSProperties; words?: CSSProperties }) {
    const { w, h, x, y, clear, figure, top, foot } = IssueCover.sheet, name = `${game.toLowerCase()}.`, scale = figure / 64;
    return <div className="issue">
      <svg className="rays" style={rays} viewBox={`0 0 ${w} ${h}`} aria-hidden="true" focusable="false">
        <path d={IssueCover.rays()} /></svg>
      <svg className="face" viewBox={`0 0 ${w} ${h}`} aria-hidden="true" focusable="false">
        <rect className="paper" width={w} height={top} /><rect className="paper" y={foot} width={w} height={h - foot} />
        <circle className="paper" cx={x} cy={y} r={clear} />
        <g transform={`translate(${x - figure / 2} ${y - figure / 2}) scale(${scale})`}>
          <Figures.View figure={Identity.figure} size="whole" apart="issue" /></g>
        <g className="words" style={words}>
          <text className="small" x={24} y={38}>{edition[0]}</text>
          <text className="small" x={w - 24} y={38} textAnchor="end">{edition[1]}</text>
          <text className="name" x={x} y={104} textAnchor="middle" fontSize={IssueCover.size(name)}>{name}</text>
          <rect className="rule" x={24} y={top - 5} width={w - 48} height={3} />
          <rect className="rule" x={24} y={foot + 2} width={w - 48} height={1.2} />
          <text className="small" x={x} y={538} textAnchor="middle">{line}</text></g>
      </svg>
    </div>;
  }
  // The size of a name's letter: a name longer than the game's is set smaller, so that none asked for (?name=) runs off
  // the sheet.
  static size(name: string): number {
    return Math.floor(IssueCover.sheet.name * Math.min(1, Identity.game.length / (name.length - 1)));
  }
  // The rays, one path: each from the edge of the clear middle to past the sheet's furthest corner.
  static rays(): string {
    const { h, x, y, clear, rays } = IssueCover.sheet;
    const at = (turn: number, r: number) => `${(x + Math.cos(turn) * r).toFixed(1)} ${(y + Math.sin(turn) * r).toFixed(1)}`;
    return Array.from({ length: rays }, (_, i) => (i + .5) / rays * 2 * Math.PI)
      .map(turn => `M${at(turn, clear - 14)}L${at(turn, h)}`).join('');
  }
}

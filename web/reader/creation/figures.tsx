import type { ReactNode } from 'react';
import type { Figure } from '../../../src/creation/protocol';

// A small figure as the engine names it (Figure: a cell of a sheet of square figures, light on dark, one above another;
// the callings' own, the owner's, 28 November, evening), drawn in the ink it is given: the name's beside it, or the
// Westernesse stab's prism. The sheet is read as a mask in an SVG of the page's own, its light the figure and its dark
// nothing, so that the same white-on-black sheet draws grey, white or any fill. An SVG mask, not a stylesheet's: a
// stylesheet's mask is fetched as a cross-origin image, and a page opened from a file (the specs', a saved site) is
// refused it, the figure gone.
export class Figures {
  // Where the page finds a sheet: beside the paintings, the same bytes as assets/ holds (callings.png is
  // assets/classes.png).
  static src(sheet: string): string { return `paintings/figures/${sheet}.png`; }
  // The mask's id on the page: one per figure, so that the same figure drawn twice reads one mask; a figure drawn apart
  // (the stab's, which the page puts away) by a name of its own.
  static id(f: Figure, apart = 'figure'): string { return `${apart}-${f.sheet}-${f.at}`; }
  // fill: the paint, by default the ink of the words beside it; label: what the figure is said as, where it is alone.
  // defs: what the fill names, where it is a paint of its own (the stab's prism); apart: its mask's own name.
  static View({ figure, className = 'figure', fill = 'currentColor', label, defs, apart }: { figure: Figure;
    className?: string; fill?: string; label?: string; defs?: ReactNode; apart?: string }) {
    const id = Figures.id(figure, apart), w = figure.w ?? 64, h = figure.h ?? 64;
    // A cell not square (a card's face, 128 by 200) is drawn at its own shape.
    const shaped = w === h ? className : `${className} tall`;
    return <svg className={shaped} viewBox={`0 0 ${w} ${h}`} focusable="false" {...label ? { role: 'img', 'aria-label': label }
      : { 'aria-hidden': true }}>
      <defs><mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width={w} height={h}>
        <image href={Figures.src(figure.sheet)} x="0" y={-h * figure.at} width={w} height={h * figure.of} /></mask>
        {defs}</defs>
      <rect width={w} height={h} fill={fill} mask={`url(#${id})`} />
    </svg>;
  }
}

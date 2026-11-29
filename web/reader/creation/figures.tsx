import type { ReactNode } from 'react';
import type { Figure } from '../../../src/creation/protocol';
import { FigureMark, type FigureSize } from '../../../src/presentation/figure-mark';

// A figure, the design system's one (FigureMark, doc/design/foundations.md: the owner, 29 November, "they need to
// become design system elements"; OR-2512): a calling's at one of its three sizes, a card's face at its own shape,
// drawn in the ink it is given: the name's beside it, or the Westernesse stab's prism. The sheet is read as a mask in
// an SVG of the page's own, its light the figure and its dark nothing, so that the same white-on-black sheet draws
// grey, white or any fill. An SVG mask, not a stylesheet's: a stylesheet's mask is fetched as a cross-origin image, and
// a page opened from a file (the specs', a saved site) is refused it, the figure gone. The encyclopedia writes the same
// element (FigureMark.svg).
export class Figures {
  static src(sheet: string): string { return FigureMark.src(sheet); }
  static id(f: Figure, apart = 'figure'): string { return FigureMark.id(f, apart); }
  // size: the design system's (tiny, icon, whole); className: a place's own class beside the system's; fill: the
  // paint, by default the ink of the words beside it; label: what the figure is said as, where it is alone. defs: what
  // the fill names, where it is a paint of its own (the stab's prism); apart: its mask's own name.
  static View({ figure, size, className, fill = 'currentColor', label, defs, apart }: { figure: Figure; size: FigureSize;
    className?: string; fill?: string; label?: string; defs?: ReactNode; apart?: string }) {
    const p = FigureMark.parts(figure, size, apart);
    return <svg className={FigureMark.classes(figure, size, className)} {...p.px ? { width: p.px, height: p.px } : {}}
      viewBox={`0 0 ${p.w} ${p.h}`} focusable="false" {...label ? { role: 'img', 'aria-label': label }
        : { 'aria-hidden': true }}>
      <defs><mask id={p.id} maskUnits="userSpaceOnUse" x="0" y="0" width={p.w} height={p.h}>
        <image href={p.href} x="0" y={p.y} width={p.w} height={p.height} /></mask>
        {defs}</defs>
      <rect width={p.w} height={p.h} fill={fill} mask={`url(#${p.id})`} />
    </svg>;
  }
}

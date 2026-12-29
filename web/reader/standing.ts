import type { CSSProperties } from 'react';
import type { Paint } from '../../src/ports/presentation-resources';

// A sitter's cut-out set by the figure in it and never by its picture's frame (DR-548; the owner, 29 December: "flush
// with the bottom and right (and always as full-height as we can represent)"): the engine's measure of where the paint
// is, said to the page's sheet, which places it (talk.css, .sitter). One way for whichever page shows somebody large.
export class Standing {
  static by({ left, crown, right, foot, wide, cut, side }: Paint) {
    const style = { '--left': String(left), '--crown': String(crown), '--right': String(right), '--foot': String(foot),
      '--wide': String(wide) } as CSSProperties;
    return { 'data-side': side, 'data-cut': cut === 'both' ? 'left right' : cut, style };
  }
}

import type { Figure } from '../creation/protocol';
import { CardPictures } from '../ports/card-picture';

export type FigureSize = 'tiny' | 'icon' | 'whole';
// A figure as the design system draws it (doc/design/foundations.md, the figure; the owner, 29 November: "if we use
// them here … they need to become design system elements"; OR-2512): one cell of a sheet of figures, light on dark,
// read as a mask and filled in the ink of the words beside it (or the stab's prism). A calling's cell is square, 64 px,
// drawn at one of three sizes, each a whole fraction of it so that its pixels fall on the screen's: tiny (16, a
// quarter: the making's rail), icon (32, a half: a row, an entry, the review, the encyclopedia; the owner, "one tick
// higher magnification (small-medium icon size)") and whole (64: the one come forward), never another. A cell not
// square (a card's face, 128 by 200: the arcana) is drawn at its own shape (`tall`), its size its place's. The page
// draws it (Figures.View) and the encyclopedia writes it (FigureMark.svg) from the same parts, so that it is one mark.
export class FigureMark {
  static readonly cell = 64;
  static readonly px: Readonly<Record<FigureSize, number>> = { tiny: 16, icon: 32, whole: 64 };
  // Where a page finds a sheet: beside the paintings (callings.png is assets/classes.png, byte for byte); root: the
  // way from the page to the site's root (the encyclopedia's pages are a folder down).
  static src(sheet: string, root = ''): string { return `${root}${CardPictures.sheet(sheet)}`; }
  // The mask's id on the page: one per figure, so that the same figure drawn twice reads one mask; a figure drawn apart
  // (the stab's, which the page puts away) by a name of its own.
  static id(f: Figure, apart = 'figure'): string { return `${apart}-${f.sheet}-${f.at}`; }
  // Whether its cell is the square one the three sizes are fractions of.
  static square(f: Figure): boolean { return (f.w ?? FigureMark.cell) === (f.h ?? FigureMark.cell); }
  // The classes it is drawn by: the design system's and its size's (or `tall`, a cell of its own shape), then a
  // place's own.
  static classes(f: Figure, size: FigureSize, own?: string): string {
    return ['calling-figure', FigureMark.square(f) ? `figure-${size}` : 'tall', ...own ? [own] : []].join(' ');
  }
  // The parts both draw it from: its size in pixels (a square cell's, by its size; none for a cell of its own shape,
  // which its place sizes), its cell's width and height, its mask's id, the sheet and where the cell stands in it.
  static parts(f: Figure, size: FigureSize, apart?: string, root?: string) {
    const w = f.w ?? FigureMark.cell, h = f.h ?? FigureMark.cell;
    return { ...FigureMark.square(f) ? { px: FigureMark.px[size] } : {}, w, h, id: FigureMark.id(f, apart),
      href: FigureMark.src(f.sheet, root), y: -h * f.at, height: h * f.of };
  }
  // As markup, for a page written whole (the encyclopedia): the same element the page draws.
  static svg(f: Figure, { size, fill = 'currentColor', label, apart, root, own }: { size: FigureSize; fill?: string;
    label?: string; apart?: string; root?: string; own?: string }): string {
    const p = FigureMark.parts(f, size, apart, root);
    const said = label ? `role="img" aria-label="${label.replace(/"/g, '&quot;')}"` : 'aria-hidden="true"';
    const sized = p.px ? `width="${p.px}" height="${p.px}" ` : '';
    return `<svg class="${FigureMark.classes(f, size, own)}" ${sized}viewBox="0 0 ${p.w} ${p.h}" `
      + `focusable="false" ${said}><defs><mask id="${p.id}" maskUnits="userSpaceOnUse" x="0" y="0" width="${p.w}" `
      + `height="${p.h}"><image href="${p.href}" x="0" y="${p.y}" width="${p.w}" height="${p.height}"></image></mask>`
      + `</defs><rect width="${p.w}" height="${p.h}" fill="${fill}" mask="url(#${p.id})"></rect></svg>`;
  }
  // How the figure is drawn, for a stylesheet: its pixels never smoothed where they fall on the screen's one for one
  // (whole on any screen, icon on a screen of two pixels to the point and more, tiny at four); where a cell's pixels
  // are halved or quartered on a screen of fewer, an even mean of each two by two (the browser's own, aligned to the
  // cell: a nearest pick had dropped every other line of the figures, which are drawn a pixel wide).
  static readonly css = `
.calling-figure { display: block; flex: none; overflow: visible; }
.calling-figure.figure-tiny { width: 16px; height: 16px; }
.calling-figure.figure-icon { width: 32px; height: 32px; }
.calling-figure.figure-whole { width: 64px; height: 64px; }
.calling-figure.figure-whole image { image-rendering: pixelated; }
@media (min-resolution: 2dppx) { .calling-figure.figure-icon image { image-rendering: pixelated; } }
@media (min-resolution: 4dppx) { .calling-figure.figure-tiny image { image-rendering: pixelated; } }
`;
}

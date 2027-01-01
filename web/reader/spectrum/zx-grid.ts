import { useEffect, useState, type Dispatch, type SetStateAction } from 'react';

// The Spectrum's screen as a grid of character cells (the owner, 29 November: "make the image take up the entire
// background. No transparency or any effects that couldn't be made on ZX spectrum"): the painting fills the page at the
// Spectrum's density, a pixel of it two of the face's, so that each 8×8 cell of the painting is two by two of the
// face's characters, and every solid box of words stands on whole cells of it, as a Spectrum drew text by attribute
// cells. k: how many CSS pixels a pixel of the face is (two on a desk; on a phone the most whole device pixels that
// leave about thirty-two columns, as the Spectrum had); cell: a painting cell in CSS pixels (16k); cols and rows: the
// whole cells the page holds, a cell less each way than the window; sx and sy: what is left over each side, across
// and down (CSS pixels), which the painting bleeds into and the console's line reaches across, so that no
// border stands about the screen (the owner, 1 December: "thought we were getting rid of it").
export interface ZxGrid {
  k: number; cell: number; cols: number; rows: number; phone: boolean; sx?: number; sy?: number;
}
// Where the box of words stands, in cells: its left column and width, its top row, and the most rows it may take.
export interface ZxPlace { left: number; width: number; top: number; most: number }
// A region of a template that divides the screen (the fight's foes, actions and log), in cells: fixed by the grid.
export interface ZxRect { left: number; top: number; width: number; height: number }
export interface ZxField { foes: ZxRect; actions: ZxRect; log: ZxRect; company: ZxRect }
export class ZxGrids {
  static of(width: number, height: number, dpr: number): ZxGrid {
    const narrow = width <= 900, k = !narrow ? 2 : dpr >= 3 ? 4 / 3 : 1.5, cell = 16 * k;
    // A cell less each way than the page holds, the rest each side (half a cell or more) the painting's bleed.
    const cols = Math.max(8, Math.floor(width / cell) - 1), rows = Math.max(8, Math.floor(height / cell) - 1);
    const sx = Math.max(0, (width - cols * cell) / 2), sy = Math.max(0, (height - rows * cell) / 2);
    return { k, cell, cols, rows, phone: cols < 30, sx, sy };
  }
  // The phone box is paper through the bleed. A menu can use the inset and one character
  // beyond it on either side while keeping every letter on the grid (OR-10330). At a desk a row's band runs through the
  // box's inset too, so that no letter touches its edge; its words use the inset in a fight alone, whose rows bear no
  // mark: "Shoot with the shortbow: the dead cat" was a letter longer than its line (OR-13467).
  static outset(grid: ZxGrid): number { return grid.phone ? 2 : 1; }
  static rowWidth(grid: ZxGrid): number {
    return this.place(grid, true, 4).width * 2 - 4 + (grid.phone ? 2 * this.outset(grid) : 0);
  }
  static use(): ZxGrid {
    const [grid, set] = useState(() => ZxGrids.now());
    useEffect(ZxGrids.watch.bind(ZxGrids, set), []);
    return grid;
  }
  // Measured again when the window resizes, and when Options' size changes the page's zoom (data-size), which resizes
  // nothing a resize observer sees.
  static watch(set: Dispatch<SetStateAction<ZxGrid>>): () => void {
    const again = ZxGrids.again.bind(ZxGrids, set);
    const watch = new ResizeObserver(again), sized = new MutationObserver(again);
    watch.observe(document.documentElement);
    sized.observe(document.documentElement, { attributes: true, attributeFilter: ['data-size'] });
    return ZxGrids.unwatch.bind(ZxGrids, watch, sized);
  }
  static again(set: Dispatch<SetStateAction<ZxGrid>>): void { set(g => ZxGrids.same(g, ZxGrids.now())); }
  static unwatch(watch: ResizeObserver, sized: MutationObserver): void { watch.disconnect(); sized.disconnect(); }
  // The grid kept where the page's change leaves it as it was (no new screen for a pixel's resize).
  static same(was: ZxGrid, now: ZxGrid): ZxGrid {
    return now.cols === was.cols && now.rows === was.rows && now.k === was.k && now.sx === was.sx && now.sy === was.sy
      ? was : now;
  }
  // The window as the zoomed page sees it (the owner, 29 November, night: the Spectrum's boxes stood past the window at
  // Options' Larger): the page is zoomed by Options' size (--z, reader.css), so the window is its CSS size divided by
  // that zoom, and each cell is drawn on that many more device pixels.
  static now(): ZxGrid {
    if (typeof innerWidth !== 'number') { return ZxGrids.of(1280, 800, 1); }
    const z = Number(getComputedStyle(document.documentElement).getPropertyValue('--z')) || 1;
    return ZxGrids.of(innerWidth / z, innerHeight / z, (devicePixelRatio || 1) * z);
  }
  // The box of words, in one place on every page (the owner, 29 November: "We shouldn't flip between full screen menus
  // and side menus; let's choose one menu style and stick to it"; OR-3053): on a phone the whole width at the foot (the
  // painting above it, at least a third of the page where there is one); on a desk at the right, a cell in from the
  // edges, its foot a cell above the console's line (the owner, 13 December, OR-8548: "fixed hard to the bottom"; it
  // floats a little over it, as the fight's regions do), whether or not a painting stands beside it (the title,
  // Options and the making of a life too, which had stood in a box in the middle). The fight's actions stand in the
  // same columns (ZxGrids.field). Its height is its words', in whole cells (rows), no more than most.
  // need: the cells the answer to the last press takes, whole (ZxTold.need): the painting gives way to it.
  static place(grid: ZxGrid, pictured: boolean, rows: number, need = 0): ZxPlace {
    const { cols } = grid;
    if (grid.phone) {
      const all = grid.rows - 2, most = pictured ? Math.min(all, Math.max(all - Math.ceil(grid.rows / 3), need)) : all;
      const h = Math.min(rows, most);
      return { left: 0, width: cols, most, top: grid.rows - 2 - h };
    }
    // A cell of the painting over it at the least, the console's line across the foot.
    const most = grid.rows - 3, h = Math.min(rows, most), width = ZxGrids.column(grid);
    return { left: cols - width - 1, width, most, top: grid.rows - 2 - h };
  }
  // The place of a page that is its name and its rows (ZxParts.named): on the screen's middle, wide enough for the name
  // at its size; a little over the middle, where the eye has it.
  static middle(grid: ZxGrid, name: string, rows: number): ZxPlace {
    const top = Math.max(1, Math.floor((grid.rows - rows) * .44)), most = grid.rows - 3;
    if (grid.phone) { return { left: 0, width: grid.cols, most, top }; }
    const width = Math.min(grid.cols, Math.ceil(name.length * ZxGrids.named(grid, name) / 2) + 2);
    return { left: Math.floor((grid.cols - width) / 2), width, most, top };
  }
  // How many times the machine's letter such a name is set: whole, so that every pixel of it stands on the grid, as
  // large as the line holds, and no more than four.
  static named(grid: ZxGrid, name: string): number {
    const across = Math.floor((grid.cols * 2 - 2) / Math.max(1, name.length));
    return Math.max(1, Math.min(4, across, Math.floor(grid.rows / 4)));
  }
  // The menu's column at a desk: its width in cells, the same on every page: about nine twentieths of the screen,
  // twenty cells at the least where the screen leaves the fight's foes ten beside it.
  static column(grid: ZxGrid): number {
    return Math.min(grid.cols - 2, Math.max(Math.min(20, grid.cols - 15), Math.round(grid.cols * 0.45)));
  }
  // The cells a pictured screen's boxes leave to its painting, where a likeness's face is held (ZxPainting.held): on a
  // desk the columns left of the box of words, over the console's line; on a phone the rows over
  // the most the box at the foot may take (its words' height changes from screen to screen, and the painting is
  // filtered once for a screen); in the fight, the cells between the regions (none
  // wide enough to hold a face, so the whole screen's middle).
  static clear(grid: ZxGrid, field = false): ZxRect {
    const { cols, rows } = grid;
    if (field) { return { left: 0, top: 0, width: cols, height: rows }; }
    const box = ZxGrids.place(grid, true, rows);
    return grid.phone ? { left: 0, top: 0, width: cols, height: Math.max(1, box.top) }
      : { left: 0, top: 0, width: Math.max(1, box.left), height: rows - 1 };
  }
  // Where a company stands together on a page of its own (DR-487): on the foot of the cells the box leaves, each as
  // wide as in a fight or wider where there is the room, and as high as a figure of that width.
  static gathered(grid: ZxGrid, many: number): ZxRect {
    const at = ZxGrids.clear(grid), width = Math.min(at.width - 2, 9 * many);
    const height = Math.min(at.height, Math.round(1.35 * width / many + 1.75));
    const left = at.left + 1 + Math.floor((at.width - 2 - width) / 2);
    return { left, top: at.top + at.height - height, width, height };
  }
  // The fight broken apart (the owner, 29 November: "enemies at top left, actions at top right, history at wide log
  // along the bottom"): three regions on whole cells, each fixed by the grid and never by its words, so that nothing
  // moves when a row is lit or a line told. On a desk the foes and the actions side by side, a
  // cell in and a cell apart, and the log the whole width under them, a cell above the console's line; on a phone the
  // three stacked the whole width, foes, actions, log, a row of the painting between each. The painting shows only in
  // the cells outside them. The foes have the height of three ranks of small figures and no more, whatever the
  // screen's (DR-631), and the telling and the rows the rest. The company is drawn as they are: at a desk at the
  // telling's right, from its head down, as wide as one of them or, past three, as the actions; on a phone over the
  // actions.
  // ours: how many they are. over: of a fight that has ended, how many rows there are to go on by: on a phone the rest
  // of the actions' room is the telling's, whose end had lain under its fold below a hand's breadth of nothing
  // (OR-14282).
  static field(grid: ZxGrid, ours = 1, over = 0): ZxField {
    const { cols, rows } = grid;
    if (grid.phone) {
      // The company as high as their ranks of two are, on the lowest phones by smaller figures. Elsewhere the actions
      // have nine rows at the least: the heading, why the fight was handed back in two lines, three rows, and what the
      // lit one costs in two (eight, at 390 by 844 and one pixel to one, had cut the last of it).
      const low = rows < 32, actions = over ? Math.min(6, 3 + over) : Math.max(low ? 6 : 9, Math.round(rows * 0.28));
      const stand = Math.min(6, ZxGrids.ranks(ours, 2) - (low ? 1 : 0));
      const foes = Math.min(ZxGrids.foes, Math.max(4, rows - 6 - actions - stand));
      const log = rows - 3 - actions - stand - foes;
      const logTop = rows - 1 - log;
      return { foes: { left: 0, top: 0, width: cols, height: foes },
        company: { left: 0, top: foes + 1, width: cols, height: stand },
        actions: { left: 0, top: foes + 1 + stand, width: cols, height: actions },
        log: { left: 0, top: logTop, width: cols, height: log } };
    }
    // Rows 1 to rows - 3 for the regions, two between the foes and the log (one on a short screen); the log all that is
    // under them.
    const low = ZxGrids.low(grid), gap = low ? 1 : 2, orders = low ? ZxGrids.unkeyed : ZxGrids.actions;
    // The actions in the menu's own column (ZxGrids.column), the foes in what is left of the width, a cell between
    // them.
    const actions = ZxGrids.column(grid), foes = cols - 3 - actions;
    const top = foes < ZxGrids.abreast ? Math.max(ZxGrids.foes, Math.min(ZxGrids.file, rows - 9 - gap)) : ZxGrids.foes;
    const log = Math.max(4, rows - 3 - gap - top);
    const wide = ours > 3 ? actions : ZxGrids.rank, foot = 1 + top + gap + log;
    const tall = Math.min(foot - 1 - orders, ZxGrids.ranks(ours, ours > 3 ? 2 : 1));
    return { foes: { left: 1, top: 1, width: foes, height: top },
      actions: { left: cols - 1 - actions, top: 1, width: actions, height: orders },
      log: { left: 1, top: 1 + top + gap, width: cols - 2 - wide, height: log },
      company: { left: cols - 1 - wide, top: Math.min(1 + top + gap, foot - tall), width: wide, height: tall } };
  }
  // The foes' height in cells: three ranks of two and a half, a quarter apart, half a cell over them and under.
  static readonly foes = 9;
  // The height so many ranks of small figures take, up to three: two and a quarter each, a quarter apart, half a cell
  // over them and under.
  static ranks(many: number, abreast: number): number {
    return Math.min(ZxGrids.foes, Math.ceil(Math.max(1, Math.ceil(many / abreast)) * 2.5 + 0.75));
  }
  // One of the company to a rank: a figure of two cells, half a cell, and a name of fifteen letters.
  static readonly rank = 11;
  // The least width two to a rank stand in: two figures of two cells, and a name of nine letters beside each. In less
  // (1024 by 768; a tablet held upright) all six stand in one file, and the region is as high as that asks, where the
  // telling is left six rows.
  static readonly abreast = 15;
  static readonly file = 18;
  // The fight's actions' least height in cells: the heading, four rows and More…, the line that says the lit one (two
  // lines) and the keys on two, a line apart, in half a cell's padding: sixteen lines of the face, eight cells and a
  // fraction, and a row's second line spare (OR-8748: at 1366 by 650 and 1536 by 730 nine had held them to the pixel
  // but for the turn's line, and the keys' line stood under the region's foot on every page of the fight).
  static readonly actions = 10;
  // On a screen as low as a small laptop's the keys give their two lines to the company, who stand under the actions.
  static readonly unkeyed = 8;
  static low(grid: ZxGrid): boolean { return !grid.phone && grid.rows < 22; }
  // The painting's grid: a cell more each side than the screen's, drawn a cell out past its edges, so that it reaches
  // the window's (the bleed: no border); and a region of the screen's cells as the bleed's.
  static bleed(grid: ZxGrid): ZxGrid { return { ...grid, cols: grid.cols + 2, rows: grid.rows + 2 }; }
  static bled(r: ZxRect): ZxRect { return { ...r, left: r.left + 1, top: r.top + 1 }; }
  // How many rows a page of a long list shows: the rest a page at a time (O and P, or More…).
  // The four at a time on every screen (the owner, 29 November: "I'm sometimes seeing more than 4 options").
  static per(_grid: ZxGrid): number { return 4; }
}

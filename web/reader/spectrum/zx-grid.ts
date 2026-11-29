import { useEffect, useState } from 'react';

// The Spectrum's screen as a grid of character cells (the owner, 29 November: "make the image take up the entire
// background. No transparency or any effects that couldn't be made on ZX spectrum"): the painting fills the page at the
// Spectrum's density, a pixel of it two of the face's, so that each 8×8 cell of the painting is two by two of the
// face's characters, and every solid box of words stands on whole cells of it, as a Spectrum drew text by attribute
// cells. k: how many CSS pixels a pixel of the face is (two on a desk; on a phone the most whole device pixels that
// leave about thirty-two columns, as the Spectrum had); cell: a painting cell in CSS pixels (16k); cols and rows: the
// whole cells the page holds (what is left over is the border, under a cell wide, black as the Spectrum's).
export interface ZxGrid { k: number; cell: number; cols: number; rows: number; phone: boolean }
// Where the box of words stands, in cells: its left column and width, its top row, and the most rows it may take.
export interface ZxPlace { left: number; width: number; top: number; most: number }
export class ZxGrids {
  static of(width: number, height: number, dpr: number): ZxGrid {
    const narrow = width <= 900, k = !narrow ? 2 : dpr >= 3 ? 4 / 3 : 1.5, cell = 16 * k;
    // A cell less each way than the page holds: the console's border, half a cell or more about the screen.
    const cols = Math.max(8, Math.floor(width / cell) - 1), rows = Math.max(8, Math.floor(height / cell) - 1);
    return { k, cell, cols, rows, phone: cols < 30 };
  }
  static use(): ZxGrid {
    const [grid, set] = useState(() => ZxGrids.now());
    useEffect(() => {
      const watch = new ResizeObserver(() => set(g => ZxGrids.same(g, ZxGrids.now())));
      watch.observe(document.documentElement);
      return watch.disconnect.bind(watch);
    }, []);
    return grid;
  }
  // The grid kept where the page's change leaves it as it was (no new screen for a pixel's resize).
  static same(was: ZxGrid, now: ZxGrid): ZxGrid {
    return now.cols === was.cols && now.rows === was.rows && now.k === was.k ? was : now;
  }
  static now(): ZxGrid {
    return typeof innerWidth === 'number' ? ZxGrids.of(innerWidth, innerHeight, devicePixelRatio || 1)
      : ZxGrids.of(1280, 800, 1);
  }
  // The box of words: on a phone the whole width at the foot (the painting above it, at least a third of the page where
  // there is one); on a desk beside the painting at the right, a cell in from the edges, or in the middle where
  // there is none. Its height is its words', in whole cells (rows), no more than most.
  static place(grid: ZxGrid, pictured: boolean, rows: number): ZxPlace {
    const { cols } = grid;
    if (grid.phone) {
      const most = pictured ? grid.rows - 2 - Math.ceil(grid.rows / 3) : grid.rows - 2, h = Math.min(rows, most);
      const top = pictured ? grid.rows - 1 - h : Math.max(1, Math.floor((grid.rows - 1 - h) / 2));
      return { left: 0, width: cols, most, top };
    }
    // The status line across the top, the console's line across the foot.
    const most = grid.rows - 3, h = Math.min(rows, most);
    if (pictured) {
      const width = Math.min(cols - 2, Math.max(20, Math.round(cols * 0.45)));
      return { left: cols - width - 1, width, most, top: grid.rows - 1 - h };
    }
    const width = Math.min(cols - 2, 32);
    return { left: Math.floor((cols - width) / 2), width, most, top: Math.max(2, Math.floor((grid.rows - 1 - h) / 2)) };
  }
  // How many rows a page of a long list shows: the rest a page at a time (O and P, or More…).
  // The four at a time on every screen (the owner, 29 November: "I'm sometimes seeing more than 4 options").
  static per(_grid: ZxGrid): number { return 4; }
  // A store's list, the one long list there is (AGENTS.md: long lists only in a store), as many as the screen holds.
  static list(grid: ZxGrid): number { return grid.phone ? 6 : Math.max(4, Math.min(9, Math.floor(grid.rows / 3))); }
}

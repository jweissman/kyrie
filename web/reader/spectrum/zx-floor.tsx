import { createContext, useEffect, useRef, useState } from 'react';
import { ZxColour, type ZxInk } from './zx-colour';
import { ZxFilter, type ZxScreen } from './zx-filter';
import { ZxGrids, type ZxGrid, type ZxRect } from './zx-grid';
import { ZxPainting } from './zx-painting';
import type { ZxPicture } from './zx-screen';

// The floor of a place that is walked (WalkedReader), behind the words of whoever is spoken with there, in the
// Spectrum's dress (OR-14352): one still of it, taken as they were spoken to, drawn as any painting is, in the
// machine's two colours to a cell and filling the screen behind its solid box. Their likeness stands on it, a screen of
// its own on whole cells, with a line about it and a black edge, as the machine laid one picture on another.
export class ZxFloor {
  // The still that lies under what is said, if one does: empty until it has come, and the screen is black behind them.
  static readonly Under = createContext<string | undefined>(undefined);
  static readonly kinds: ReadonlySet<string> = new Set(['talk', 'trade']);
  // The most cells of a likeness, across and down, and how many of the floor's are left over it.
  private static readonly most = [13, 17] as const;
  private static readonly over = 2;
  // Where the likeness stands: on the foot of the cells that the box leaves, in the middle of them.
  static stands(clear: ZxRect): ZxRect {
    const height = Math.max(4, Math.min(ZxFloor.most[1], clear.height - ZxFloor.over - 1));
    const width = Math.max(3, Math.min(ZxFloor.most[0], clear.width - 2, Math.round(height * 0.78)));
    return { left: clear.left + Math.floor((clear.width - width) / 2), top: clear.top + clear.height - height - 1,
      width, height };
  }
  // The one screen laid on the other, its colours with it, and the black edge and the line in its own outermost cells.
  static laid(floor: ZxScreen, likeness: ZxScreen, at: ZxRect): ZxScreen {
    const pixels = floor.pixels.slice(), cells = floor.cells.slice(), tone = floor.tone?.slice(), edge = 2;
    const { width: wide, height: tall } = likeness, across = floor.width / 8;
    for (let y = 0; y < tall; y++) {
      const to = (at.top * 8 + y) * floor.width + at.left * 8;
      pixels.set(likeness.pixels.subarray(y * wide, (y + 1) * wide), to);
      const out = Math.min(y, tall - 1 - y), line = likeness.cells[0]!.ink;
      if (out <= edge) { pixels.fill(out < edge ? 0 : line, to, to + wide); }
      if (out >= edge) { pixels[to + edge] = line; pixels[to + wide - 1 - edge] = line; }
      pixels.fill(0, to, to + edge).fill(0, to + wide - edge, to + wide);
    }
    for (let y = 0; y < at.height; y++) {
      for (let x = 0; x < at.width; x++) {
        const to = (at.top + y) * across + at.left + x, from = y * at.width + x;
        cells[to] = likeness.cells[from]!;
        if (likeness.tone) { tone?.set(likeness.tone.subarray(from * 6, from * 6 + 6), to * 6); }
      }
    }
    return { width: floor.width, height: floor.height, pixels, cells, ...tone ? { tone } : {} };
  }
  private static async drawn(still: string, picture: ZxPicture, { cols, rows }: ZxGrid, at: ZxRect, ink: ZxInk):
    Promise<ZxScreen | undefined> {
    const likeness = { across: (picture.across ?? 50) / 100, down: (picture.focus ?? 30) / 100, x: 0.5, y: 0.45,
      clear: [0, 0, 1, 1] as [number, number, number, number] };
    const size = { width: cols * 8, height: rows * 8 };
    const black = { screen: ZxFilter.screen(new Uint8Array(size.width * size.height * 4), size) };
    const [floor, face] = await Promise.all([still ? ZxPainting.filtered(still, size) : black,
      ZxPainting.filtered(picture.src, { width: at.width * 8, height: at.height * 8,
        ...picture.sitter ? { sitter: likeness } : {} })]);
    if (!floor || !('screen' in floor)) { return undefined; }
    const under = ZxColour.dress(floor.screen, ink);
    return face && 'screen' in face ? ZxFloor.laid(under, ZxColour.dress(face.screen, ink), at) : under;
  }
  static View({ still, picture, grid, ink = ZxColour.white }: { still: string; picture: ZxPicture; grid: ZxGrid;
    ink?: ZxInk }) {
    const canvas = useRef<HTMLCanvasElement>(null), [done, draw] = useState(''), wide = ZxGrids.bleed(grid);
    const at = ZxFloor.stands(ZxGrids.bled(ZxGrids.clear(grid))), { cols, rows } = wide;
    const by = [still, picture.src, cols, rows, at.width, at.height, ink.ink, ink.bright].join(' ');
    useEffect(() => {
      let live = true;
      void ZxFloor.drawn(still, picture, wide, at, ink).then(made => {
        if (!live || !made) { return; }
        canvas.current?.getContext('2d')?.putImageData(ZxPainting.image(made), 0, 0);
        draw(by);
      });
      return () => { live = false; };
    }, [by]);
    return <canvas ref={canvas} className="zx-canvas" width={cols * 8} height={rows * 8} data-region="painting"
      data-floor="" data-painting={picture.src} data-drawn={done === by || undefined} aria-hidden="true" />;
  }
}

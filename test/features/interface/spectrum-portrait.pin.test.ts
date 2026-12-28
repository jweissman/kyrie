import { describe, expect, it } from 'bun:test';
import { ZxGrids } from '../../../web/reader/spectrum/zx-grid';
import { ZxPainting } from '../../../web/reader/spectrum/zx-painting';
import { Likeness } from '../../../src/paintings/likeness';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Interface › The Spectrum's likenesses (the owner, 29
// November, having played it: "Portraits definitely need to be centered more in the visible space we have"; OR-3050):
// a talk's, a trade's and the book's likeness is held with its face in the middle of the cells the box of words leaves
// to the painting (at a desk the columns left of the box; on a phone the rows over it), from where the engine says the
// face sits in it (Portrait's focus and across: pcs.json's at for a player character's sheet), never the painting's
// middle; the painting still covers the screen, and is never drawn past its own edges. The face's place on the screen
// measured in the browser is test/spectrum-hour-browser's.
class Sitting {
  static readonly sizes = [{ width: 1280, height: 800, dpr: 1 }, { width: 390, height: 844, dpr: 3 }];
  // Where the likeness is drawn and its face lands on the screen, for a painting of a size whose face is at across,
  // down; and whether it covers every clear cell.
  static landed(img: { width: number; height: number }, size: { width: number; height: number; dpr: number },
    face: { across: number; down: number }) {
    const grid = ZxGrids.of(size.width, size.height, size.dpr), clear = ZxGrids.clear(grid);
    const sitter = ZxPainting.held({ across: face.across * 100, focus: face.down * 100 }, clear, grid);
    const width = grid.cols * 8, height = grid.rows * 8, cell = (n: number) => n * 8;
    const drawn = ZxPainting.crop(img, { width, height, focus: face.down * 100, sitter });
    const e = 1e-6, covers = drawn.dx <= cell(clear.left) + e && drawn.dy <= cell(clear.top) + e
      && drawn.dx + drawn.dw >= cell(clear.left + clear.width) - e
      && drawn.dy + drawn.dh >= cell(clear.top + clear.height) - e;
    return { grid, clear, drawn, x: drawn.face![0], y: drawn.face![1], covers };
  }
}
describe('Interface › The Spectrum\'s likenesses', () => {
  it('holds a likeness\'s face in the middle of the cells the box leaves, at a desk and on a phone', () => {
    for (const size of Sitting.sizes) {
      // A player character's square sheet, its face where pcs.json says (a warrior's), and an old master's upright one.
      for (const [img, face] of [[{ width: 512, height: 512 }, { across: 0.5, down: 0.43 }],
        [{ width: 600, height: 760 }, { across: 0.5, down: 0.25 }]] as const) {
        const at = Sitting.landed(img, size, face);
        const cx = (at.clear.left + at.clear.width / 2) / at.grid.cols;
        const cy = (at.clear.top + at.clear.height / 2) / at.grid.rows;
        expect(Math.abs(at.x - cx)).toBeLessThan(0.02);
        expect(Math.abs(at.y - cy)).toBeLessThan(0.02);
        // In the clear cells: left of the box at a desk, over it on a phone.
        expect(at.x * at.grid.cols).toBeLessThan(at.clear.left + at.clear.width);
        expect(at.y * at.grid.rows).toBeLessThan(at.clear.top + at.clear.height);
        expect(at.covers).toBe(true);
      }
    }
  });
  it('ends a likeness where the box of words begins, at a desk, and at the screen\'s side on a phone', () => {
    const [desk, phone] = Sitting.sizes.map(size =>
      Sitting.landed({ width: 600, height: 760 }, size, { across: 0.5, down: 0.25 }));
    // It reaches past there, and had shown over the box's top and under its foot.
    expect(desk!.drawn.dx + desk!.drawn.dw).toBeGreaterThan(desk!.drawn.until!);
    expect(desk!.drawn.until).toBeCloseTo(ZxGrids.place(desk!.grid, true, desk!.grid.rows).left * 8, 6);
    expect(phone!.drawn.until).toBeCloseTo(phone!.grid.cols * 8, 6);
  });
  it('holds the face as near as the painting reaches where it sits at an edge, every clear cell still covered', () => {
    for (const size of Sitting.sizes) {
      const at = Sitting.landed({ width: 512, height: 512 }, size, { across: 0.95, down: 0.05 });
      expect(at.covers).toBe(true);
      // No more than the zoom past covering the clear cells.
      const cover = Math.max(at.clear.width * 8 / 512, at.clear.height * 8 / 512);
      expect(at.drawn.dw / 512).toBeLessThanOrEqual(cover * ZxPainting.zoom + 1e-9);
    }
  });
  it('reads where the face sits from the engine: a player character\'s sheet by pcs.json, an old master\'s at its middle', () => {
    const warrior = Likeness.portrait('pcs/warrior-human-man');
    expect(warrior.across).toBe(Math.round(Likeness.pcs.get('pcs/warrior-human-man')!.at[0]! * 100));
    expect(warrior.focus).toBe(Math.round(Likeness.pcs.get('pcs/warrior-human-man')!.at[1]! * 100));
    expect(Likeness.portrait('abbess').across).toBe(50);
    // A likeness drawn as a screen's picture is held at that face.
    expect(ZxPainting.sitter(warrior.large, warrior)).toEqual({ src: warrior.large, focus: warrior.focus,
      across: warrior.across, sitter: true });
  });
  it('lays a screen\'s painting over the whole screen about its middle where it is no likeness, as it was', () => {
    const drawn = ZxPainting.crop({ width: 1000, height: 500 }, { width: 400, height: 400, focus: 50 });
    expect(drawn).toEqual({ dx: -200, dy: 0, dw: 800, dh: 400 });
  });
});

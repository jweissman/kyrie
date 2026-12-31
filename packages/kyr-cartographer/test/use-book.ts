import type { Made, Piece, Use, UseBook } from '../src/index';

// A setting of the drawer's own, for its tests: a bath-house, of rooms that no game has.
export class BathHouse {
  private static readonly small: Pick<Use, 'long' | 'short'> = { long: [3, 5], short: [3, 4] };
  private static readonly broad: Pick<Use, 'long' | 'short'> = { long: [7, 9], short: [5, 7] };
  private static readonly shapes: Use['shapes'] = { built: ['square', 'ell', 'cut'], cut: ['square', 'cut'], cave: ['cave'] };
  static readonly book: UseBook = {
    uses: {
      plain: { long: [5, 7], short: [4, 5], shapes: this.shapes, pieces: [{ kind: 'bench', how: 'walls', across: 2, n: 1, odds: 0.5 },
        { kind: 'pillar', how: 'corners', odds: 0.4 }] },
      changing: { ...this.small, shapes: this.shapes, pieces: [{ kind: 'bed', how: 'walls', along: 2, n: 1 },
        { kind: 'shelf', how: 'walls', across: 2, n: 1 }] },
      plunge: { ...this.broad, floods: true, shapes: { built: ['round', 'cut'], cut: ['round'], cave: ['cave'] },
        pieces: [{ kind: 'pillar', how: 'corners' }] },
      hot: { ...this.small, shapes: { built: ['round', 'square'], cut: ['round'], cave: ['cave'] },
        pieces: [{ kind: 'fire', how: 'middle' }, { kind: 'stool', how: 'strewn', n: 2 }] },
      supper: { ...this.broad, shapes: this.shapes, pieces: [{ kind: 'table', how: 'middle', along: 4, clear: true },
        { kind: 'pillar', how: 'rows' }, { kind: 'stool', how: 'strewn', n: 3 }] },
      spring: { ...this.broad, shapes: { built: ['apse', 'cross'], cut: ['apse'], cave: ['cave'] },
        pieces: [{ kind: 'altar', how: 'before', across: 2 }, { kind: 'brazier', how: 'flank', across: 2 }] } },
    rough: { pillar: 'spike' },
    left: this.left };
  private static left(this: void, _: Made, age: number, wet: number): Piece[] {
    return [{ kind: 'rubble', how: 'walls', n: age }, { kind: 'mushroom', how: 'walls', n: wet }];
  }
}

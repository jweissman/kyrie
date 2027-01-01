import type { Wanted } from './drawn';
import { FigureHands } from './figure-hands';

// The solids that the mesh was made after, drawn beside it to be held against it: one picture at a time, by a worker.
export class FigureBeside {
  readonly canvas = Object.assign(document.createElement('canvas'), { className: 'figure-beside', hidden: true });
  private readonly hands = new FigureHands('figure-worker.js', 1);
  private last = '';
  show(wanted: Omit<Wanted, 'shade' | 'fine'>): void {
    const told = JSON.stringify(wanted);
    if (told === this.last || !this.hands.ready) { return; }
    this.last = told;
    this.hands.ask({ ...wanted, fine: 1, shade: { unit: 8, size: [16, 16], foot: [4, 4] } }, ({ figure }) => {
      const { canvas } = this, [width, height] = wanted.size;
      if (canvas.width !== width || canvas.height !== height) { Object.assign(canvas, { width, height }); }
      canvas.getContext('2d')!.putImageData(new ImageData(figure, width, height), 0, 0);
    });
  }
}

import type { Point } from 'kyr-cartographer';
import type { Thing } from '../arena-painter';
import type { Box } from '../arena-types';
import type { Rat } from './hall-rats';

// Three pale stars that go slowly round over the head of one that has run into a wall, for as long as it is stunned
// (DR-772, OR-14438): that is when to strike it, and so they are seen by their own light, in the darkest hall. They go
// round, and are never lit and put out.
export class HallDazed {
  // How many there are, how far about its head and how high they go, in squares; how long once round takes, and how
  // long they take to come and to go, in milliseconds; and how far before its middle its head is.
  private static readonly is = { many: 3, wide: 0.44, up: 1.2, round: 1700, comes: 180, goes: 260,
    head: 0.55 } as const;
  private static readonly sheet = { one: 96, unit: 170 } as const;
  private static readonly none: Box = [0, 0, 0, 0];
  private made?: HTMLCanvasElement;
  things(rats: ReadonlyMap<number, Rat>, still: boolean): Thing[] {
    return [...rats.values()].flatMap(rat => rat.boar?.does === 'lies' && rat.dead === undefined
      ? this.over(rat.at, rat.boar, still) : []);
  }
  private over([x, y]: Point, { way: [a, b], since, lasts }: NonNullable<Rat['boar']>, still: boolean): Thing[] {
    const { is: { many, wide, up, round, comes, goes, head }, sheet: { one, unit }, none } = HallDazed;
    const far = Math.hypot(a, b) || 1, size = Math.min(1, since / comes, (lasts - since) / goes);
    if (size <= 0.05) { return []; }
    const [mx, my] = [x + a / far * head, y + b / far * head], picture = this.made ??= HallDazed.drawn();
    return Array.from({ length: many }, (_, i): Thing => {
      const turn = (i / many + (still ? 0 : since / round)) * 2 * Math.PI;
      return { key: 'hall/dazed', picture, cut: [0, 0, one, one], shade: none, foot: [one / 2, one / 2],
        unit: unit / size, at: [mx + Math.cos(turn) * wide, my + Math.sin(turn) * wide], up, wide: 0.2, glows: true };
    });
  }
  // One of them, with a dark edge, or it would not be seen on pale stone.
  private static drawn(): HTMLCanvasElement {
    const { one } = this.sheet, canvas = Object.assign(document.createElement('canvas'), { width: one, height: one });
    const on = canvas.getContext('2d')!, [far, near] = [one * 0.42, one * 0.15];
    on.translate(one / 2, one / 2);
    on.beginPath();
    for (let i = 0; i < 8; i++) {
      const turn = (i / 8 - 0.25) * 2 * Math.PI, out = i % 2 ? near : far;
      on.lineTo(Math.cos(turn) * out, Math.sin(turn) * out);
    }
    on.closePath();
    Object.assign(on, { lineJoin: 'round', lineWidth: 9, strokeStyle: 'rgba(26, 16, 12, .8)', fillStyle: '#fbeec8' });
    on.stroke();
    on.fill();
    return canvas;
  }
}

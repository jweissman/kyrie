import type { Point } from 'kyr-cartographer';
import type { Box } from '../arena-types';
import type { Thing } from '../arena-painter';
import { HallSelves } from './hall-selves';

// A pane of force (OR-14335), as it is seen from wherever the floor is looked at from: a wall, curved about whoever it
// stands before and taller than their breast, pale where its rim is. Drawn once for each of so many ways, as it stands
// and as it takes a blow, on one sheet.
export class HallPanes {
  // How many ways, how many points across each picture is, and how many to a square; how far off it stands, how high it
  // is, in squares, and how far round it goes, to either side.
  private static readonly is = { ways: 24, one: 192, unit: 64, off: 0.95, high: 1.25, half: 0.95 } as const;
  private static sheet?: HTMLCanvasElement;
  private static readonly none: Box = [0, 0, 0, 0];
  things(panes: HallSelves['panes'], [x, y]: Point): Thing[] {
    const { ways, one, unit, off } = HallPanes.is, picture = HallPanes.sheet ??= HallPanes.drawn();
    return panes.map(({ way, since }) => {
      const n = (Math.round(way / 2 / Math.PI * ways) % ways + ways) % ways, lit = since < HallSelves.lit ? 1 : 0;
      const down = Math.sin(way) * off;
      return { key: 'hall/panes', picture, cut: [n * one, lit * one, one, one], shade: [...HallPanes.none],
        foot: [one / 2, one * 0.62 + down * unit], unit, at: [x, y + down], up: 0, wide: 1, glows: true };
    });
  }
  private static drawn(): HTMLCanvasElement {
    const { ways, one, unit } = this.is;
    const canvas = Object.assign(document.createElement('canvas'), { width: one * ways, height: one * 2 });
    const on = canvas.getContext('2d')!;
    for (let n = 0; n < ways * 2; n++) {
      on.save();
      on.translate((n % ways + 0.5) * one, (Math.floor(n / ways) + 0.62) * one);
      on.scale(unit, unit);
      this.pane(on, n % ways / ways * 2 * Math.PI, n >= ways);
      on.restore();
    }
    return canvas;
  }
  // Its foot goes along the floor, and its head as far above that all the way, highest at its middle.
  private static pane(on: CanvasRenderingContext2D, way: number, lit: boolean): void {
    // Never turned quite edge on to the eye, or there would be nothing of it to see.
    const seen = Math.max(0.72, Math.abs(Math.sin(way))) * (Math.sin(way) < -0.1 ? -1 : 1);
    const faces = Math.atan2(seen, Math.sign(Math.cos(way)) * Math.sqrt(1 - seen * seen));
    const { off, high, half } = this.is, steps = 20, foot: Point[] = [], head: Point[] = [];
    for (let i = 0; i <= steps; i++) {
      const part = i / steps * 2 - 1, turn = faces + part * half;
      const x = Math.cos(way) * off + (Math.cos(turn) - Math.cos(faces)) * off;
      const y = Math.sin(way) * off + (Math.sin(turn) - Math.sin(faces)) * off;
      foot.push([x, y - 0.06]);
      head.push([x, y - high * (1 - 0.35 * part ** 4)]);
    }
    const light = on.createLinearGradient(0, -high - off, 0, off);
    for (const [at, ink] of lit ? [[0, 'rgba(235, 246, 255, .8)'], [1, 'rgba(130, 190, 255, .55)']] as const
      : [[0, 'rgba(160, 205, 255, .46)'], [1, 'rgba(70, 130, 240, .2)']] as const) { light.addColorStop(at, ink); }
    on.fillStyle = light;
    on.beginPath();
    for (let i = 0; i < steps; i++) {
      for (const [n, [x, y]] of [foot[i]!, foot[i + 1]!, head[i + 1]!, head[i]!].entries()) {
        if (n) { on.lineTo(x, y); } else { on.moveTo(x, y); }
      }
    }
    on.fill();
    // Its rim goes along its head and down its two sides: seen from the edge, its foot would cross that.
    on.beginPath();
    for (const [x, y] of [foot[0]!, ...head, foot[steps]!]) { on.lineTo(x, y); }
    for (const [wide, ink] of [[0.14, 'rgba(110, 170, 255, .35)'], [0.045, lit ? '#ffffff' : 'rgba(214, 234, 255, .95)']] as const) {
      Object.assign(on, { strokeStyle: ink, lineWidth: wide, lineJoin: 'round' });
      on.stroke();
    }
  }
}

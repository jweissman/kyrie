import { ArenaRatFigure } from '../arena-rat-figure';
import type { Strip } from '../arena-types';

// The few pictures of the plain hall, made in the page: a piece of floor that is laid again and again, a colour for
// each side of a wall, and a bolt with its shadow.
export class HallPictures {
  // How many squares across the piece of floor is.
  static readonly across = 8;
  static readonly bolt = { size: [32, 32], unit: 64, foot: [16, 16] } satisfies Partial<Strip>;
  private static canvas(wide: number, tall: number, draw: (on: CanvasRenderingContext2D) => void): HTMLCanvasElement {
    const canvas = Object.assign(document.createElement('canvas'), { width: wide, height: tall });
    draw(canvas.getContext('2d')!);
    return canvas;
  }
  // Flags of four greys that differ by little, so that the floor is seen to go by, with a dark joint between. unit: how
  // many points of the screen there are to a square, a whole number, so that it is laid point for point.
  static floor(unit: number): HTMLCanvasElement {
    const { across } = this, greys = ['#2b2a2d', '#2e2d30', '#29282b', '#313033'];
    return this.canvas(across * unit, across * unit, on => {
      on.fillStyle = '#1d1c1f';
      on.fillRect(0, 0, across * unit, across * unit);
      for (let y = 0; y < across; y++) {
        for (let x = 0; x < across; x++) {
          on.fillStyle = greys[(x * 5 + y * 3 + (x * y) % 7) % 4]!;
          on.fillRect(x * unit + 1, y * unit + 1, unit - 1, unit - 1);
        }
      }
    });
  }
  // A rat each way it faces, at each part of its step, and dead, its shadow with it: a hundred of them are then laid as
  // a hundred pictures, and none is drawn. rat: how many ways, how many parts of a step, how many squares one picture
  // is, and how far a whole step goes, by which its legs are drawn (ArenaRatFigure).
  static readonly rat = { ways: 16, steps: 6, across: 1.5, whole: 2 * Math.PI / 5 } as const;
  // Which of its ways is nearest to that which one faces, however often it has turned about, and to whichever side.
  static way(facing: number): number {
    const { ways } = this.rat;
    return (Math.round(facing / (2 * Math.PI) * ways) % ways + ways) % ways;
  }
  static rats(unit: number): HTMLCanvasElement {
    const { ways, steps, across, whole } = this.rat, one = Math.ceil(across * unit);
    return this.canvas(ways * one, (steps + 1) * one, on => {
      for (let y = 0; y <= steps; y++) {
        for (let x = 0; x < ways; x++) {
          const how = { facing: x / ways * 2 * Math.PI, gone: y / steps * whole, dead: y === steps };
          ArenaRatFigure.draw(on, [(x + 0.5) * one, (y + 0.5) * one], unit, how);
        }
      }
    });
  }
  // The line of a rat each way it faces, and no more of it, to be seen through whatever hangs over it.
  static lines(unit: number): HTMLCanvasElement[] {
    const { ways, across } = this.rat, one = Math.ceil(across * unit);
    return Array.from({ length: ways }, (_, way) => this.canvas(one, one, on => {
      ArenaRatFigure.line(on, [one / 2, one / 2], unit, way / ways * 2 * Math.PI);
    }));
  }
  static flat(ink: string): HTMLCanvasElement {
    return this.canvas(8, 8, on => { on.fillStyle = ink; on.fillRect(0, 0, 8, 8); });
  }
  // The ten digits in a row, of a blow and under it of a wound, each with a dark edge, and an empty place for the
  // shadow that none has.
  static readonly digit = { size: [24, 40], unit: 52, foot: [12, 20], none: [240, 0, 24, 40] } as const;
  static digits(): HTMLCanvasElement {
    const [w, h] = this.digit.size;
    return this.canvas(w * 11, h * 2, on => {
      Object.assign(on, { font: '600 27px Georgia, serif', textAlign: 'center', textBaseline: 'middle', lineWidth: 5,
        lineJoin: 'round', strokeStyle: '#120b0b' });
      for (const [row, ink] of ['#ffd9cc', '#ff8f80'].entries()) {
        on.fillStyle = ink;
        for (let n = 0; n < 10; n++) {
          on.strokeText(String(n), (n + 0.5) * w, (row + 0.5) * h);
          on.fillText(String(n), (n + 0.5) * w, (row + 0.5) * h);
        }
      }
    });
  }
  // A spark and its shadow.
  static readonly spark = { size: [16, 16], unit: 48, foot: [8, 8] } satisfies Partial<Strip>;
  static sparks(): HTMLCanvasElement {
    return this.canvas(32, 16, on => {
      const light = on.createRadialGradient(8, 8, 0, 8, 8, 8);
      for (const [at, ink] of [[0, '#fff6dc'], [0.3, '#f0c66a'], [0.55, 'rgba(224, 160, 60, .5)'],
        [1, 'rgba(224, 160, 60, 0)']] as const) { light.addColorStop(at, ink); }
      on.fillStyle = light;
      on.fillRect(0, 0, 16, 16);
      on.fillStyle = 'rgba(8, 8, 12, .4)';
      on.beginPath();
      on.ellipse(24, 8, 4, 2.2, 0, 0, 7);
      on.fill();
    });
  }
  static bolts(): HTMLCanvasElement {
    return this.canvas(64, 32, on => {
      const light = on.createRadialGradient(16, 16, 0, 16, 16, 15);
      for (const [at, ink] of [[0, '#ffffff'], [0.28, '#e4ecff'], [0.42, 'rgba(127, 156, 255, .75)'],
        [1, 'rgba(127, 156, 255, 0)']] as const) { light.addColorStop(at, ink); }
      on.fillStyle = light;
      on.fillRect(0, 0, 32, 32);
      on.fillStyle = 'rgba(8, 8, 12, .4)';
      on.beginPath();
      on.ellipse(48, 16, 9, 5, 0, 0, 7);
      on.fill();
    });
  }
}

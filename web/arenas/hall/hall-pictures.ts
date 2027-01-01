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
  static flat(ink: string): HTMLCanvasElement {
    return this.canvas(8, 8, on => { on.fillStyle = ink; on.fillRect(0, 0, 8, 8); });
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

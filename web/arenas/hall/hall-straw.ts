import type { Point } from 'kyr-cartographer';

// A figure of straw on a post, for practice, drawn as the floor's own things are: seen from above and a little from the
// south. leans: how far it is knocked over just now, across and down the page.
export class HallStraw {
  static readonly tall = 1.5;
  static readonly wide = 0.5;
  private static readonly ink = { post: '#4b3420', sack: '#a98d58', shade: '#7d663c', tie: '#4b3a22', head: '#b79c68',
    shadow: 'rgba(8, 8, 12, .45)' } as const;
  // How it rocks, so many milliseconds after it was knocked so far: to and fro, and less each time.
  static rocks(knocked: number, since: number): number {
    return since > 1200 ? 0 : knocked * Math.exp(-since / 300) * Math.sin(since / 70);
  }
  static as(leans: Point, on: CanvasRenderingContext2D, put: Point,
    unit: number): void { this.draw(on, put, unit, leans); }
  static draw(on: CanvasRenderingContext2D, [x, y]: Point, unit: number, [lx, ly]: Point): void {
    const { ink } = this;
    on.save();
    on.translate(x, y);
    on.scale(unit, unit);
    this.shape(on, ink.shadow, () => { on.ellipse(0.28, 0.12, 0.46, 0.15, 0.45, 0, 7); });
    this.shape(on, ink.post, () => { on.ellipse(0, 0, 0.2, 0.1, 0, 0, 7); });
    // It turns about the foot of its post, further the higher it is: up the page it is seen the longer, and down it the
    // shorter.
    on.transform(1, 0, -lx, 1 - ly * 0.7, 0, 0);
    this.shape(on, ink.post, () => { on.rect(-0.045, -0.6, 0.09, 0.6); on.rect(-0.46, -0.97, 0.92, 0.08); });
    this.shape(on, ink.sack, () => {
      on.moveTo(-0.24, -1.04); on.quadraticCurveTo(0, -1.12, 0.24, -1.04);
      on.quadraticCurveTo(0.33, -0.7, 0.2, -0.42); on.quadraticCurveTo(0, -0.34, -0.2, -0.42);
      on.quadraticCurveTo(-0.33, -0.7, -0.24, -1.04);
    });
    this.shape(on, ink.shade, () => {
      on.moveTo(0.08, -1.08); on.lineTo(0.24, -1.04); on.quadraticCurveTo(0.33, -0.7, 0.2, -0.42);
      on.lineTo(0.07, -0.38);
    });
    this.shape(on, ink.tie, () => { on.rect(-0.28, -0.76, 0.56, 0.05); on.rect(-0.11, -1.11, 0.22, 0.05); });
    this.shape(on, ink.head, () => { on.ellipse(0, -1.25, 0.15, 0.17, 0, 0, 7); });
    on.restore();
  }
  private static shape(on: CanvasRenderingContext2D, fill: string, path: () => void): void {
    on.beginPath();
    path();
    on.fillStyle = fill;
    on.fill();
  }
}

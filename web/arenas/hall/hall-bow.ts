import type { Point } from 'kyr-cartographer';

// A short bow as it is drawn by hand, for the painter that has nobody in the round (OR-14334): its stave, its string
// and the arrow on that, as somebody of one square's size about their own feet holds it.
export class HallBow {
  // Half its length, how far its string is from the hand, and how far that is drawn, in squares.
  private static readonly is = { half: 0.5, brace: 0.17, draw: 0.38 } as const;
  // hand: where the hand that holds it is, across and down, and how high; facing: which way it is aimed. draws: how
  // far it is drawn, to 1, or let go; nothing, as it is only carried.
  static draw(on: CanvasRenderingContext2D, [x, y, up]: readonly [number, number, number],
    { facing, draws }: { facing: number; draws?: number }): void {
    const { half, brace, draw } = HallBow.is;
    const put = HallBow.put.bind(HallBow, [x, y - up, facing]);
    const pull = draws === undefined || draws > 1 ? 0 : draws, tips = [put(brace, half), put(brace, -half)] as const;
    const string = put(brace + pull * draw, 0);
    on.beginPath();
    on.moveTo(...tips[0]);
    on.lineTo(...string);
    on.lineTo(...tips[1]);
    Object.assign(on, { strokeStyle: '#e6dfcd', lineWidth: 0.02, lineCap: 'round', lineJoin: 'round' });
    on.stroke();
    for (const [ink, wide] of [['#1d150d', 0.1], ['#9a7444', 0.055]] as const) {
      on.beginPath();
      on.moveTo(...tips[0]);
      on.bezierCurveTo(...put(-0.05, half * 0.6), ...put(-0.05, -half * 0.6), ...tips[1]);
      Object.assign(on, { strokeStyle: ink, lineWidth: wide });
      on.stroke();
    }
    if (pull) { HallBow.arrow(on, string, put(-0.22, 0)); }
  }
  // So far back from the hand, and so far up from it.
  private static put([x, y, facing]: readonly [number, number, number], back: number, high: number): Point {
    return [x - Math.cos(facing) * back, y - Math.sin(facing) * back * 0.7 - high];
  }
  private static arrow(on: CanvasRenderingContext2D, from: Point, to: Point): void {
    for (const [ink, wide, part] of [['#1d150d', 0.07, 1], ['#b48d58', 0.035, 1], ['#cfd3d6', 0.06, 0.14]] as const) {
      on.beginPath();
      on.moveTo(to[0] + (from[0] - to[0]) * part, to[1] + (from[1] - to[1]) * part);
      on.lineTo(...to);
      Object.assign(on, { strokeStyle: ink, lineWidth: wide });
      on.stroke();
    }
  }
}

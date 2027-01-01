import type { Point } from 'kyr-cartographer';

// The flames of Burning Hands as a picture (OR-14260), drawn for the very way they go: out of the hands, over all the
// floor that they burn and no more, with a ragged edge. Each has a row of steps, and under them the light that each
// throws on the floor.
export class HallFlare {
  // How many steps; how many points there are to a square; how many squares a step is across; from how high off the
  // floor they go; a quarter of a turn, which is how wide they are; and how many ways they are drawn for.
  static readonly is = { steps: 7, unit: 36, ways: 16, across: 7.4, up: 0.72, wide: Math.PI / 2 } as const;
  private static readonly tongues = 9;
  // From the edge inward: the ink of each, how far it goes, and how wide.
  private static readonly inks = [['#a5300c', 1.04, 1.04], ['#e2601a', 0.97, 0.96], ['#fa9d30', 0.84, 0.84],
    ['#ffd271', 0.64, 0.66], ['#fff4cf', 0.4, 0.44]] as const;
  private static readonly unit = HallFlare.is.unit;
  static readonly one = Math.ceil(HallFlare.is.across * HallFlare.unit);
  // One picture for all that go about the same way and as far, and its name. far: in squares.
  private static readonly all = new Map<string, HTMLCanvasElement>();
  static of([x, y]: Point, far: number): { key: string; picture: HTMLCanvasElement; turn: number } {
    const { all, is: { ways } } = HallFlare, each = 2 * Math.PI / ways;
    const turn = Math.round(Math.atan2(y, x) / each) * each;
    const key = `hall/fan/${turn.toFixed(2)}/${far}`, picture = all.get(key) ?? HallFlare.drawn(turn, far);
    all.set(key, picture);
    return { key, picture, turn };
  }
  private static drawn(turn: number, far: number): HTMLCanvasElement {
    const { is: { steps }, one, unit } = HallFlare;
    const canvas = Object.assign(document.createElement('canvas'), { width: steps * one, height: one * 2 });
    const on = canvas.getContext('2d')!;
    for (let n = 0; n < steps * 2; n++) {
      const step = n % steps;
      on.save();
      on.translate((step + 0.5) * one, (n < steps ? 0.5 : 1.5) * one);
      on.scale(unit, unit);
      const how = { turn, far, step };
      if (n < steps) { HallFlare.flames(on, how); } else { HallFlare.light(on, how); }
      on.restore();
    }
    return canvas;
  }
  // They are out at once, and then die from the hands outward and thin into tongues.
  private static part(step: number): { out: number; from: number; deep: number; strong: number } {
    const late = Math.max(0, step - 2) / (HallFlare.is.steps - 2);
    return { out: step ? 1 : 0.8, from: 0.08 + 0.6 * late ** 1.5, deep: 0.16 + 0.34 * late,
      strong: 1 - 0.75 * late ** 2 };
  }
  // A place so far along them, and so much to a side: they come down from the hands to the floor.
  private static place(turn: number, out: number, aside: number, far: number): Point {
    const up = HallFlare.is.up * Math.max(0, 1 - out / far);
    return [Math.cos(turn + aside) * out, Math.sin(turn + aside) * out - up];
  }
  private static flames(on: CanvasRenderingContext2D, { turn, far, step }: { turn: number; far: number;
    step: number }): void {
    const { out, from, strong } = HallFlare.part(step);
    for (const [i, [ink, long, wide]] of HallFlare.inks.entries()) {
      const end = far * out * long;
      // What is brightest goes first.
      if (end * 0.9 < from * far) { continue; }
      Object.assign(on, { fillStyle: ink, globalAlpha: strong * (i ? 0.9 : 0.7) });
      HallFlare.ragged(on, { turn, far, step, end, wide: HallFlare.is.wide * wide, from: from * far });
      on.fill();
    }
  }
  private static ragged(on: CanvasRenderingContext2D, { turn, far, step, end, wide, from }: { turn: number; far: number;
    step: number; end: number; wide: number; from: number }): void {
    const { tongues, place } = HallFlare, { deep } = HallFlare.part(step), each = wide / tongues;
    on.beginPath();
    on.moveTo(...place(turn, from, -wide / 2 * 0.9, far));
    for (let i = 0; i < tongues; i++) {
      // No two are of a length, and each licks another way at the next step.
      const long = end * (1 - 0.11 * ((i * 0.618 + step * 0.37) % 1)), left = -wide / 2 + i * each;
      const lick = (((i * 0.38 + step * 0.29) % 1) - 0.5) * each * 0.7, low = end * (1 - deep);
      on.lineTo(...place(turn, low, left, far));
      on.quadraticCurveTo(...place(turn, long * 0.95, left + each * 0.12, far),
        ...place(turn, long, left + each / 2 + lick, far));
      on.quadraticCurveTo(...place(turn, long * 0.93, left + each * 0.88, far), ...place(turn, low, left + each, far));
    }
    on.lineTo(...place(turn, from, wide / 2 * 0.9, far));
    on.quadraticCurveTo(...place(turn, from * 1.25, 0, far), ...place(turn, from, -wide / 2 * 0.9, far));
  }
  // All the floor they burn, lit to its edge.
  private static light(on: CanvasRenderingContext2D, { turn, far, step }: { turn: number; far: number;
    step: number }): void {
    const { strong } = HallFlare.part(step), { is: { wide } } = HallFlare;
    const glow = on.createRadialGradient(0, 0, 0, 0, 0, far);
    for (const [at, ink] of [[0, 'rgba(255, 190, 90, .6)'], [0.8, 'rgba(255, 130, 40, .45)'],
      [1, 'rgba(230, 90, 20, .2)']] as const) { glow.addColorStop(at, ink); }
    Object.assign(on, { fillStyle: glow, globalAlpha: strong });
    on.beginPath();
    on.moveTo(0, 0);
    on.arc(0, 0, far, turn - wide / 2, turn + wide / 2);
    on.fill();
  }
}

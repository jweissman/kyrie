import type { U, V } from './built-mesh';
import type { BuiltParts } from './built-parts';
import { BuiltShip } from './built-ship';

// The harbour's crane, on a platform of its own: a wheel that two people walk in, as high as a house; the rope that it
// winds, up over an arm that goes out over the ship; and a net of jars on the end of that.
export class BuiltCrane {
  private static readonly parts = 16;
  constructor(private readonly of: BuiltParts, private readonly box: readonly [number, number, number, number],
    private readonly up: readonly [floor: number, top: number]) {}
  put(): void {
    const { box: [x, y, wide, deep], up: [floor, top], of } = this, middle: V = [x + wide * 0.62, y + deep * 0.62,
      floor + 2.15];
    this.wheel(middle, 1.95, 1.15);
    const post: V = [x + wide * 0.24, y + deep * 0.5, floor], head: V = [post[0], post[1], top - 1.2];
    of.beam(post, head, [0.5, 0.5], 'bark');
    for (const [a, b] of [[-1.3, 0], [1.3, 0], [0, -1.3]] as const) {
      of.beam([post[0] + a, post[1] + b, floor], [post[0], post[1], floor + 2.6], [0.24, 0.24], 'bark');
    }
    // The axle runs into the post, and the rope goes up it from there.
    of.beam([post[0], middle[1], middle[2]], [middle[0] + 1.2, middle[1], middle[2]], [0.3, 0.3], 'bark');
    for (const far of [-0.85, 0.85]) {
      of.beam([middle[0] + 1.1, middle[1] + far, floor], [middle[0], middle[1] + far * 0.9, middle[2]], [0.2, 0.2],
        'bark');
      of.beam([middle[0] - 1.1, middle[1] + far, floor], [middle[0], middle[1] + far * 0.9, middle[2]], [0.2, 0.2],
        'bark');
    }
    const tip: V = [post[0] - 1.2, y + deep + 5.6, top], root: V = [post[0], post[1], top - 3.4];
    of.beam(root, tip, [0.34, 0.4], 'bark'); of.beam(head, tip, [0.07, 0.07], 'rope');
    of.beam([post[0], post[1] - 0.1, head[2]], [post[0], post[1] - 2, floor + 0.2], [0.07, 0.07], 'rope');
    of.beam([post[0], middle[1], middle[2]], head, [0.08, 0.08], 'rope');
    this.net([tip[0], tip[1], floor - 1.5], top);
  }
  private wheel([x, y, z]: V, far: number, wide: number): void {
    const { of } = this, { parts: round } = BuiltCrane;
    const on = [x, y, z] as const;
    for (let i = 0; i < round; i++) {
      for (const out of [-wide / 2, wide / 2]) { of.beam(BuiltCrane.about(on, i, [far, out]), BuiltCrane.about(on,
        i + 1, [far, out]), [0.14, 0.32],
        'boards'); }
      const line = [BuiltCrane.about(on, i, [far - 0.1, -wide / 2]), BuiltCrane.about(on, i + 1, [far - 0.1,
        -wide / 2]), BuiltCrane.about(on, i + 1, [far - 0.1, wide / 2]),
        BuiltCrane.about(on, i, [far - 0.1, wide / 2])];
      const [a, b] = [Math.cos((i + 0.5) / round * 2 * Math.PI), Math.sin((i + 0.5) / round * 2 * Math.PI)];
      for (const way of [1, -1]) { of.plate(line, [[0, 0], [0.75, 0], [0.75, wide], [0, wide]], 'boards', [a * way, 0,
        b * way]); }
      if (i % 2 === 0) { for (const out of [-wide / 2, wide / 2]) { of.beam([x, y + out, z], BuiltCrane.about(on, i,
        [far, out]), [0.1,
        0.14], 'bark'); } }
    }
  }
  // A place on a wheel, by how many of its parts round that is, how far out, and how far to the one side.
  private static about([x, y, z]: V, i: number, [far, aside]: U): V {
    const turn = i / BuiltCrane.parts * 2 * Math.PI;
    return [x + far * Math.cos(turn), y + aside, z + far * Math.sin(turn)];
  }
  private net([x, y, z]: V, top: number): void {
    const { of } = this;
    of.beam([x, y, z + 1.7], [x, y, top], [0.09, 0.09], 'rope');
    for (const [a, b, up] of [[-0.4, 0.1, 0], [0.38, 0.12, 0], [0, 0.42, 0.05], [0, -0.35, 0.05], [0.05, 0.05,
      0.5]] as const) {
      BuiltShip.jar(of, [x + a, y + b, z + up], 1);
    }
    for (let i = 0; i < 6; i++) {
      const turn = i / 6 * 2 * Math.PI, out = 0.85;
      of.run([[x, y, z - 0.15], [x + out * Math.cos(turn), y + out * Math.sin(turn), z + 0.3], [x, y, z + 1.75]],
        [0.04, 0.04], 'rope');
    }
  }
}

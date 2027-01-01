import type { V } from '../figure/space';
import { Coat, type Cut, type Hide } from './hide';
import { SnakeBone as B, type SnakeFrame } from './snake-frame';
import { Wings } from './wings';

// A serpent in the round, from its measures: one skin from its neck to the end of its tail, a head and a jaw, and
// what it may have besides: a hood, a fin, legs to every length of it, a maw, or wings.
export class SnakeMesh {
  constructor(private readonly hide: Hide, private readonly to: SnakeFrame) {
    const { hood, fin, legs, maw } = to.m;
    this.body();
    if (maw) { this.maw(); } else { this.head(); }
    if (hood) { this.hood(hood); }
    if (fin) { this.fin(fin); }
    if (legs) { this.legs(legs); }
    new Wings(hide, to.wing, to.m);
  }
  // What the end of a length hangs on: the two that meet there.
  private static on(i: number): Cut['on'] {
    return i ? i < B.many ? [B.body + i - 1, B.body + i, 0.5] : [B.body + i - 1] : [B.head, B.body, 0.5];
  }
  private body(): void {
    const { to: { line, m: { girth, deep } } } = this;
    this.hide.tube(line.map(([x, y], i): Cut => {
      const d = this.to.thick(i) * deep;
      return { at: [x, y, Math.max(d, deep * 0.25)], w: this.to.thick(i) * girth, d, on: SnakeMesh.on(i) };
    }), { sides: 6, start: 0.5, under: 0.3, ends: [false, true], belly: true });
  }
  // A place on the head: so far along it, over its middle and to a side, in parts of how long it is.
  private at(along: number, over = 0, side = 0): V {
    const { line: [[x, , z] = [0, 0, 0]], m: { head } } = this.to;
    return [x + along * head, side * head, z + over * head];
  }
  private cut([along, over]: readonly [number, number], [w, d]: readonly [number, number], bone: number): Cut {
    const { head } = this.to.m;
    return { at: this.at(along, over), w: w * head, d: d * head, on: [bone] };
  }
  private head(): void {
    const { hide, to: { m: { broad, head, jaw, horn } } } = this;
    hide.tube([this.cut([-0.12, 0], [broad * 0.7, broad * 0.5], B.head),
      this.cut([0.22, 0.03], [broad, broad * 0.66], B.head),
      this.cut([0.62, 0.02], [broad * 0.74, broad * 0.5], B.head),
        this.cut([1, -0.02], [broad * 0.4, broad * 0.26], B.head)], { sides: 6, under: 0.2 });
    hide.tube([this.cut([0.05, -broad * 0.5], [broad * 0.8, broad * 0.28], B.jaw),
      this.cut([0.6, -broad * 0.48], [broad * 0.6, broad * 0.2], B.jaw),
      this.cut([0.94, -broad * 0.36], [broad * 0.34, broad * 0.12], B.jaw)],
        { sides: 4, start: 0.5, ink: Coat.under, under: 0.3, ends: [false, true] });
    for (const side of [-1, 1]) {
      hide.eye(this.at(0.5, broad * 0.34, side * broad * 0.68), [0.5, side, 0.6], head * 0.09, { on: B.head });
      if (jaw >= 0.9) {
        hide.spike(this.at(0.86, -broad * 0.16, side * broad * 0.34),
          this.at(0.82, -broad * 0.74, side * broad * 0.32), { w: head * 0.035, on: [B.head] });
      }
      if (horn) {
        hide.spike(this.at(0.1, broad * 0.5, side * broad * 0.5),
          this.at(-0.3, broad * 0.6 + horn / head, side * broad * 0.9), { w: head * 0.08, on: [B.head] });
      }
    }
  }
  // All mouth: a ring of teeth about a dark hole.
  private maw(): void {
    const { hide, to: { m: { broad, head } } } = this;
    hide.tube([this.cut([-0.3, 0], [broad * 0.74, broad * 0.74], B.head),
      this.cut([0.5, 0], [broad * 1.12, broad * 1.12], B.head), this.cut([1, 0], [broad, broad], B.head)],
      { sides: 7, ends: [false, false] });
    hide.tube([this.cut([1, 0], [broad, broad], B.head), this.cut([0.66, 0], [broad * 0.66, broad * 0.66], B.head)],
      { sides: 7, ink: Coat.bare, ends: [false, true] });
    for (let i = 0; i < 7; i++) {
      const t = i / 7 * 2 * Math.PI, [y, z] = [Math.cos(t) * broad * 0.9, Math.sin(t) * broad * 0.9];
      hide.spike(this.at(0.98, z, y), this.at(1.36, z * 0.66, y * 0.66), { w: head * 0.09, on: [B.head] });
    }
  }
  // The neck spread to either side, behind the head.
  private hood(wide: number): void {
    const { hide, to: { line, step, m: { girth } } } = this, z = girth * 0.5;
    for (const side of [-1, 1]) {
      const edge = [[-0.2, girth * 0.2], [0.4, wide * 0.8], [1.2, wide], [2.2, wide * 0.72],
        [3.4, girth * 0.3]] as const;
      hide.flap(edge.map(([back, out]): V => [line[0]![0] - back * step, side * out, z]),
        [[B.head, B.body, 0.5], [B.body], [B.body + 1], [B.body + 2], [B.body + 3]], { thick: girth * 0.16 });
    }
  }
  private fin(high: number): void {
    const { hide, to: { line, m: { girth } } } = this;
    for (let i = 3; i < B.many; i += 3) {
      const a = line[i]!, b = line[Math.min(B.many, i + 3)]!, last = B.body + Math.min(B.many - 1, i + 2);
      const [top, next] = [i, i + 3].map(n => (this.to.thick(n) + 0.4) * girth) as [number, number];
      hide.flap([[a[0], 0, girth * 0.4], [a[0] - 2, 0, top + high], [b[0], 0, next + high * 0.8],
        [b[0], 0, girth * 0.3]], [[B.body + i], [B.body + i], [last], [last]], { ink: Coat.mane, thick: girth * 0.08 });
    }
  }
  // A pair to every length: out, and down to the floor.
  private legs(long: number): void {
    const { hide, to: { line, step, m: { girth } } } = this;
    for (let i = 0; i < B.many - 1; i++) {
      const x = line[i]![0] - step * 0.5, out = this.to.thick(i + 0.5) * girth, on = [B.body + i] as const;
      for (const side of [-1, 1]) {
        hide.flap([[x + step * 0.24, side * out * 0.8, girth * 0.4],
          [x + step * (i % 2 ? 0.5 : 0), side * (out + long * 0.6), girth * 0.62],
          [x + step * (i % 2 ? 0.5 : -0.5), side * (out + long), 0], [x - step * 0.2, side * out * 0.8, girth * 0.3]],
            [on], { ink: Coat.bare, thick: girth * 0.07 });
      }
    }
  }
}

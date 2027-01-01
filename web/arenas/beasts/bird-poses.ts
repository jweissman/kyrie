import type { V } from '../figure/space';
import { BirdBone as B, type BirdFrame } from './bird-frame';
import { Rig, type Moved, type Step } from './rig';
import { Wings, type Spread } from './wings';

// How it holds itself at a moment. lifts: how far its front is up; off: how far it has gone ahead and up from where
// it stands; neck, nape, head, jaw, look: as another beast's (FourPoses); steps: its feet, on the floor; legs: or how
// far each is drawn back and up under it, where it is off that.
interface Held { lifts?: number; over?: number; off?: readonly [ahead: number,
  up: number]; neck?: number; nape?: number;
  head?: number; jaw?: number; look?: number; tail?: readonly [lift: number, aside: number,
    when?: number]; wings?: Spread;
  steps?: readonly Step[]; legs?: readonly [back: number, up: number] }

// A bird as it stands, walks, flies, strikes, shrinks back and falls; and one without wings as it runs.
export class BirdPoses {
  private static readonly folded: Spread = { up: 0, fold: 1 };
  constructor(private readonly to: BirdFrame) {}
  get strides(): readonly [walk: number, run: number] {
    const { leg, wing = 0 } = this.to.m;
    return [leg * 0.019, wing ? Math.max(0.7, wing * 0.032) : leg * 0.042];
  }
  // How high it goes, by the length of its wings; and whether it is never seen on the floor.
  private get aloft(): number { return 26 + (this.to.m.wing ?? 0) * 0.8; }
  private row({ lifts = 0, over = 0, off: [ahead, up] = [0, 0], neck = 0, nape = 0, head = 0, jaw = 0, look = 0,
    tail: [lift, aside, when = 0] = [0, 0], wings = BirdPoses.folded, steps, legs = [0, 0] }: Held): Float32Array {
    const rig = new Rig(), { to } = this,
      root = rig.set(B.body, Rig.turned(to.hips, { lift: lifts, over }, [ahead, 0, up]));
    rig.hang(B.neck, B.body, to.neck, { lift: neck, aside: look * 0.3 });
    rig.hang(B.nape, B.neck, to.nape, { lift: nape, aside: look * 0.3 });
    rig.hang(B.head, B.nape, to.skull, { lift: head, aside: look * 0.4 });
    rig.hang(B.jaw, B.head, to.skull, { lift: -jaw });
    for (let i = 0; i < 3; i++) {
      rig.hang(B.tail + i, i ? B.tail + i - 1 : B.body, to.tail[i]!,
        { lift: -lift * (i ? 0.5 : 1), aside: aside * Math.sin(when - i * 0.9) });
    }
    for (const [i, limb] of to.legs.entries()) { rig.reach(limb, root,
      steps?.[i] ?? this.drawn(root, limb.places[3], legs)); }
    Wings.hold(rig, root, to.wing, [to.m, wings]);
    return rig.rows;
  }
  private drawn(root: Moved, [x, side, z]: V, [back, up]: readonly [number, number]): Step {
    const { leg } = this.to.m, [ahead, aside, high] = Rig.put(root, [x - back * leg, side, z + up * leg]);
    return { at: [ahead, high], side: aside, tip: -back * 1.2 };
  }
  private feet(all: readonly (readonly [ahead: number, up: number, tip?: number])[]): Step[] {
    return all.map(([ahead, up, tip = 0], i) => ({ at: [this.to.legs[i]!.places[3][0] + ahead, up], tip }));
  }
  private goes(at: number, [stands, far, high]: readonly [number, number, number]): readonly [number, number, number] {
    const t = ((at % 1) + 1) % 1;
    if (t < stands) { return [far * (0.5 - t / stands), 0, 0]; }
    const u = (t - stands) / (1 - stands), s = Math.sin(Math.PI * u);
    return [far * (u * u * (3 - 2 * u) - 0.5), high * s, -0.8 * s * (1 - u)];
  }
  still(part: number): Float32Array {
    const t = part * 2 * Math.PI, { leg, hovers } = this.to.m;
    if (hovers) { return this.flies(part, 0.3); }
    return this.row({ off: [0, leg * 0.01 * Math.sin(t)], look: 0.5 * Math.sin(t) ** 3, head: 0.08 * Math.sin(2 * t),
      tail: [0.04 * Math.sin(2 * t), 0.06, t], steps: this.feet([[leg * 0.04, 0], [-leg * 0.06, 0]]) });
  }
  // Its head goes forward in two starts to each round of its legs, and waits between.
  walk(part: number): Float32Array {
    const { leg, neck, hovers } = this.to.m, t = part * 2 * Math.PI, nods = Math.sin(2 * t);
    if (hovers) { return this.flies(part, 0.5); }
    const steps = [0, 0.5].map(off => this.goes(part - off, [0.6, this.strides[0] * 60, leg * 0.3]));
    return this.row({ off: [0, leg * 0.03 * (nods - 1)], over: 0.04 * Math.sin(t),
      neck: -0.1 * nods * Math.min(1, neck / leg),
      head: 0.1 * nods, tail: [0, 0.1, t], steps: this.feet(steps) });
  }
  run(part: number): Float32Array {
    const { leg, wing } = this.to.m, t = part * 2 * Math.PI;
    if (wing) { return this.flies(part, 1); }
    const steps = [0, 0.5].map(off => this.goes(part - off, [0.36, this.strides[1] * 36, leg * 0.5]));
    return this.row({ lifts: -0.08, off: [0, leg * (0.06 * Math.sin(2 * t + 0.8) - 0.06)], neck: -0.18, head: 0.16,
      tail: [0.15, 0.08, t],
      steps: this.feet(steps) });
  }
  // Down quicker than up, its hands coming after its arms.
  private flies(part: number, by: number): Float32Array {
    const t = part * 2 * Math.PI, beat = Math.sin(t + 0.35 * Math.sin(t)), { deep, neck } = this.to.m,
      level = this.to.m.stoop * 0.7;
    return this.row({ lifts: -level * by, off: [0, this.aloft - beat * deep * 0.22],
      neck: -0.25 * by * Math.min(1, neck / deep), head: 0.3 * by * level,
      tail: [0.1 * beat, 0], legs: [0.5 * by, 0.45],
        wings: { up: 0.12 + 0.72 * beat, hand: 0.5 * Math.sin(t - 0.9) } });
  }
  private static blown(part: number): readonly [back: number, home: number] {
    return [Rig.eased(part, 0, 0.3) * (1 - Rig.eased(part, 0.32, 0.5)),
      Rig.eased(part, 0.34, 0.5) * (1 - Rig.eased(part, 0.62, 1))];
  }
  // With its beak or its jaws, from where it stands; or off the floor, with its feet before it.
  strike(part: number): Float32Array {
    const { leg, long, blow, wing, hovers } = this.to.m, [back, home] = BirdPoses.blown(part),
      most = Math.max(back, home);
    if (!wing || blow !== 'claw') {
      const off = hovers ? this.aloft * (1 - 0.45 * home) : -leg * 0.12 * home;
      return this.row({ lifts: 0.2 * back - 0.3 * home, off: [long * (0.35 * home - 0.15 * back), off],
        neck: 0.35 * back - 0.5 * home, head: 0.3 * home,
        jaw: 0.5 * back + 0.3 * Math.max(0, home - 0.7), tail: [0.3 * home, 0], wings: hovers
          ? { up: 0.9 * back - 0.5 * home } : { up: 0.7 * most, fold: 1 - 0.7 * most },
        ...hovers ? { legs: [0.3, 0.4] as const }
          : { steps: this.feet([[leg * 0.3 * home, 0], [-leg * 0.1 * home, 0]]) } });
    }
    return this.row({ lifts: 0.55 * most,
      off: [long * (0.5 * home - 0.1 * back), this.aloft * (0.55 * back + 0.3 * home)], neck: -0.3 * most,
      head: -0.2 * most,
      jaw: 0.4 * home, tail: [-0.3 * most, 0], legs: [-0.7 * home - 0.2 * back, 0.35 * most],
        wings: { up: 0.95 * back - 0.1 * home, hand: 0.3 * back - 0.3 * home, fold: 1 - most } });
  }
  hurt(): Float32Array {
    const { leg, long, wing = 0, hovers } = this.to.m;
    return this.row({ lifts: 0.18, over: 0.12, off: [-long * 0.25, hovers ? this.aloft * 0.85 : -leg * 0.1],
      neck: 0.35, head: -0.4, look: 0.6, jaw: 0.3,
      wings: { up: 0.5, hand: -0.4, fold: wing && hovers ? 0.2 : 0.55 }, ...hovers ? { legs: [0.1, 0.3] as const }
        : { steps: this.feet([[0, 0], [-leg * 0.3, 0]]) } });
  }
  // On its breast with its wings half open; or, where it has none, over on its side.
  falls(part: number): Float32Array {
    const { to: { m: { deep, girth, wing, stoop, hovers }, hips } } = this, down = Math.min(1, part / 0.6) ** 2,
      over = Math.max(0, (part - 0.3) / 0.7) ** 1.5;
    const from = hovers ? this.aloft : 0, low = (wing ? deep * 0.5 : girth * 0.5) - hips[2];
    return this.row({ lifts: wing ? -stoop * 0.9 * down : -0.15 * down * (1 - over), over: wing ? 0.14 * down
      : 1.45 * over, off: [0, from + (low - from) * (wing ? down : Math.max(over, down * 0.4))],
      neck: -0.35 * down, head: 0.1 * down, look: 0.5 * down, jaw: 0.15 * down, legs: [0.55 * down, 0.55 * down],
      wings: { up: 0.7 * down * (1 - down) * 4 - 0.08 * down, hand: 0.1 * down,
        fold: (hovers ? 0 : 1 - down) + 0.28 * down } });
  }
}

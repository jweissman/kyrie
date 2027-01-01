import { Masonry } from './masonry';
import { quay } from './quay-measures';
import { SolidLamp } from './solid-lamp';
import type { Finish, U, V } from './solid-types';
import type { Solids } from './solids';

// The wood of a bay of a quay: the gallery on its posts, with a rail; the stair up to it; and the lamp that hangs
// there.
export class QuayTimbers {
  constructor(private readonly of: Solids) {}
  put(): void { this.boards(); this.posts(); this.rails(); this.landing(); this.stair(); this.lamp(); }
  private wood(from: V, to: V, size: U, look: Partial<Finish> = {}): void {
    this.of.beam(from, to, size, { stuff: 'wood', ...look });
  }
  // Laid along the gallery on its beams, no two that lie side by side ending together; thick, as their edge shows.
  private boards(): void {
    const { of, of: { chance: r } } = this, { from, to, lip, up, loft } = quay, back = loft - 0.1, many = 9;
    const wide = (lip - back) / many, masonry = new Masonry(of);
    for (let k = 0; k < many; k++) {
      masonry.row(from - r.of(0, 2.6), to, [2.6, 4.2], (a, b) => {
        of.piece({ at: [(a + b) / 2, back + wide * (k + 0.5), up - 0.07 + r.of(-0.008, 0.008)],
          half: [(b - a) / 2 - 0.006, wide / 2 - r.of(0.003, 0.008), 0.07], round: 0.02, rough: 0.01, fine: 1.4,
          stuff: 'wood', shade: (k === many - 1 ? 1.2 : 1) * r.of(0.94, 1.08) });
      });
    }
    for (const y of [lip - 0.34, 3.6, loft + 0.2]) {
      this.wood([from, y, up - 0.26], [to, y, up - 0.26], [0.2, 0.28], { shade: 0.8, fine: 2 });
    }
  }
  private posts(): void {
    const { of, of: { chance: r } } = this, { posts, lip, loft, up } = quay, y = lip - 0.3;
    for (const x of posts) {
      of.piece({ at: [x, y, 0.07], half: [0.3, 0.3, 0.13], stuff: 'paving', round: 0.06, rough: 0.02, shade: 1.05 });
      this.wood([x, y, 0.18], [x + r.of(-0.03, 0.03), y, up - 0.62], [0.27, 0.27], { round: 0.035, rough: 0.016,
        shade: 0.95, fine: 0.6 });
      this.wood([x, loft, up - 0.5], [x, lip + 0.12, up - 0.5], [0.24, 0.26], { shade: 0.85 });
      for (const side of [-1, 1]) {
        this.wood([x + side * 0.1, y + 0.02, up - 1.35], [x + side * 0.82, y + 0.02, up - 0.42], [0.13, 0.17],
          { shade: 0.9 });
      }
    }
  }
  private rails(): void {
    const { stair: { landing, top }, from, to, lip, up } = quay, { chance: r } = this.of, y = lip - 0.1;
    for (const [a, b] of [[from, landing], [top + 0.5, to]] as const) {
      const many = Math.max(1, Math.round((b - a) / 1.55));
      for (let i = 0; i <= many; i++) {
        const x = a + (b - a) * i / many;
        this.wood([x, y, up - 0.02], [x + r.of(-0.015, 0.015), y + r.of(-0.01, 0.01), up + 1], [0.115, 0.115],
          { shade: r.of(0.9, 1.15) });
      }
      this.wood([a - 0.1, y, up + 1.03], [b + 0.1, y + r.of(-0.01, 0.01), up + 1.03 + r.of(-0.015, 0.015)],
        [0.16, 0.085], { round: 0.03, shade: 1.15 });
      this.wood([a, y + 0.02, up + 0.52], [b, y + 0.02, up + 0.52 + r.of(-0.02, 0.02)], [0.05, 0.11]);
    }
  }
  // At the stair's head, on a post of its own.
  private landing(): void {
    const { of, of: { chance: r } } = this, { stair: { landing: x, far, top }, lip, up } = quay, y = far - 0.1;
    for (let at = lip + 0.02; at < far - 0.1; at += 0.27) {
      of.piece({ at: [(x + top) / 2 - 0.04, at + 0.13, up - 0.05 + r.of(-0.005, 0.005)],
        half: [(top - x) / 2 + 0.1 + r.of(-0.02, 0.02), 0.125, 0.045], round: 0.014, rough: 0.007, fine: 0.9,
        stuff: 'wood', whole: true, shade: r.of(0.85, 1.2) });
    }
    of.piece({ at: [x, y, 0.06], half: [0.24, 0.24, 0.1], stuff: 'paving', round: 0.05, rough: 0.02 });
    this.wood([x, y, 0.1], [x, y, up + 1.05], [0.2, 0.2], { round: 0.03, rough: 0.014 });
    this.wood([x - 0.1, y, up - 0.2], [top + 0.1, y, up - 0.2], [0.14, 0.22], { shade: 0.85 });
    this.wood([x, lip - 0.1, up + 1], [x, far, up + 1], [0.13, 0.085], { shade: 1.1 });
    this.wood([x - 0.05, y, up + 1.05], [top, y, up + 1.05], [0.15, 0.085], { shade: 1.15 });
    this.wood([x, y, up + 0.52], [top, y, up + 0.52], [0.05, 0.1]);
  }
  // Open between its steps, which lie on its strings and go out past them both ways, so that each is seen whole.
  private stair(): void {
    const { of, of: { chance: r } } = this, { stair: { foot, top, near, far }, up } = quay, many = 11;
    const run = (foot - top) / many, middle = (near + far) / 2, half = (far - near) / 2 - 0.03, rise = up / (many + 1);
    for (const y of [near + 0.3, far - 0.34]) {
      this.wood([foot + 0.06, y, -0.1], [top + 0.05, y, up - 0.34], [0.1, 0.24], { shade: 0.7 });
    }
    // Each tread laps over the one below it, is worn light at its nose and dark at its back; a board closes the rise.
    for (let i = 0; i < many; i++) {
      const x = foot - run * (i + 0.5), z = rise * (i + 1);
      of.piece({ at: [x + 0.03, middle + r.of(-0.012, 0.012), z + r.of(-0.006, 0.006)],
        half: [run * 0.5 + 0.035, half, 0.055], round: 0.028, rough: 0.012, fine: 0.6, stuff: 'wood', whole: true,
        fades: 0.62, shade: r.of(1.2, 1.45), ways: Masonry.tilted(of, 0.01) });
      of.piece({ at: [x + run * 0.5 - 0.02, middle, z - rise / 2], half: [0.016, half - 0.06, rise / 2], round: 0,
        stuff: 'wood', shade: 0.5 });
    }
    of.piece({ at: [foot + 0.28, (near + far) / 2, 0.04], half: [0.36, 0.78, 0.1], stuff: 'paving', round: 0.05,
      rough: 0.02, shade: 1.1 });
    // A post at its foot and no other, so that whoever climbs is seen.
    const { on } = QuayTimbers;
    this.wood(on(0, -0.05), on(0, 1.05), [0.1, 0.1], { shade: 1.05 });
    this.wood(on(-0.03, 1.05), on(1.02, 1.05), [0.13, 0.08], { round: 0.03, shade: 1.15 });
  }
  // So far up the stair's open side, and so high over its slope.
  private static on(this: void, part: number, over: number): V {
    const { stair: { foot, top, far }, up } = quay, from = foot + 0.05;
    return [from - (from - top) * part, far - 0.06, 0.1 + (up - 0.1) * part + over];
  }
  private lamp(): void {
    const { lamp: [x, y, z], lip } = quay, post = lip - 0.15, lamp = new SolidLamp(this.of);
    lamp.iron([x, post, z + 0.62], [x, y + 0.08, z + 0.62], 0.05);
    lamp.iron([x, post, z + 0.15], [x, y - 0.1, z + 0.6], 0.035);
    lamp.put([x, y, z]);
  }
}

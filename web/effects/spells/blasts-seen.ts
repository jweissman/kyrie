import type { Effect, Point } from '../effect-types';
import { FireParts as F, type Held, type Shown } from './fire-parts';
import { ManyParts as M, type Went } from './many-parts';
import type { Piece } from './piece';

// What goes out of the hand at once over all before it, and what goes out from one place to every side: Cone of Cold,
// Gust of Wind, Shatter (DR-737).
export class BlastsSeen {
  // Where something is that goes out in a cone: so far round of its middle, and so far out.
  private static out({ at: [x, y], way: [dx, dy] = [1, 0] }: Went, turn: number, far: number): Point {
    const go = Math.atan2(dy, dx) + turn;
    return [x + Math.cos(go) * far, y + Math.sin(go) * far];
  }
  // A white breath that runs out low over the floor with ice flying in it, and hangs there; the floor is rimed behind
  // it.
  static cold(one: Went): Shown {
    const { key, since: t, lasts, far } = one, over: Piece[] = [], among: Piece[] = [], under: Piece[] = [];
    for (let i = 0; i < 26; i++) {
      const own = `${key}/breath/${i}`, [a, b] = F.own(own), goes = far * (0.2 + 0.8 * Math.sqrt((i + 0.5) / 26)), s = t - i * 0.006;
      const run = goes * F.nears(s, 2.6 / lasts), old = (s - 0.1) / (lasts + 0.9 + b / 90);
      if (s < 0 || old > 1) { continue; }
      among.push(M.breath(own, { at: this.out(one, (a / 32 - 1) * 0.5, run), up: 0.35 + 0.35 * b / 64 + 0.2 * s },
        { R: 0.3 + 0.13 * run + 0.25 * s,
        thick: 0.62 * F.soft(s / 0.08), old: Math.max(0, old), tint: [0.58, 0.72, 0.9], hides: 0.6, long: 1.25 }));
    }
    for (let i = 0; i < 34; i++) {
      const own = `${key}/ice/${i}`, [a, b] = F.own(own), turn = (a / 32 - 1) * 0.52, s = t - F.part(`${own}/of`) * 0.16;
      for (const p of M.thrown(own, { at: this.out(one, turn, 0.5), up: 0.9 }, s, { tint: 'ice', turn: Math.atan2(one.way![1], one.way![0]) + turn,
        spread: 0, fast: far * 1.5 * (0.6 + b / 128), rise: 1.1, wide: 0.06, lives: 0.9 })) { over.push(p); }
    }
    for (const [i, [turn, off]] of ([[0, 0.3], [-0.24, 0.58], [0.24, 0.62], [-0.32, 0.88], [0, 0.9],
      [0.34, 0.9]] as const).entries()) {
      const s = t - off * lasts;
      for (const p of s > 0 ? M.pool(`${key}/rime/${i}`, this.out(one, turn, far * off), 'frost', { far: 0.7 + off * 1.1,
        come: F.nears(s, 6), seen: 0.8 * (1 - F.soft((s - 2.6) / 1.6)), t: s }) : []) { under.push(p); }
    }
    const on = F.soft(t / 0.06) * (1 - F.soft((t - lasts) / 0.5)), lights = [0.25, 0.65].map((u, i) =>
      this.light(`${key}/${i}`, this.out(one, 0, far * u * F.soft(t / lasts + 0.2)), [2.6, 0.75 * on]));
    return { under, among: among.sort(F.rows), over, lights: on > 0.02 ? lights : [] };
  }
  private static light(key: string, at: Point, [reach, bright]: Point): Effect {
    return { key, at, substance: 'light of cold', shape: 'none', size: 1, reach, bright };
  }
  // Nothing of it can be seen but what it takes with it: long threads of dust that curl at their ends, grit, and a low
  // bank of dust before it.
  static wind(one: Went): Shown {
    const { key, since: t, lasts, far } = one, among: Piece[] = [], over: Piece[] = [], runs = lasts + 0.25;
    for (let i = 0; i < 13; i++) {
      const own = `${key}/thread/${i}`, [a, b] = F.own(own), turn = (a / 32 - 1) * 0.4, s = t - F.part(`${own}/of`) * 0.22, u = s / runs;
      if (u <= 0 || u > 1.3) { continue; }
      const head = far * 1.1 * F.soft(Math.min(1, u) * 0.9 + 0.05), long = 1.3 + 2.2 * Math.sin(Math.PI * Math.min(1,
        u));
      const line = Array.from({ length: 10 }, (_, n): Held => {
        const on = Math.max(0.3, head - long * (1 - n / 9)), curls = 0.15 * Math.sin(on * 1.1 + b) * (0.4 + n / 9);
        return { at: this.out(one, turn + curls / (0.6 + on * 0.5), on),
          up: 0.25 + b / 64 * 1.1 + 0.16 * Math.cos(on * 2.1 + a) };
      });
      for (const p of M.ray(own, 'air', line, { wide: [0.05, 0.16 + 0.1 * b / 64], strong: 1 - F.soft((u - 0.7) / 0.6), t })) { among.push(p); }
    }
    for (let i = 0; i < 20; i++) {
      const own = `${key}/dust/${i}`, [a, b] = F.own(own), s = t - b / 64 * 0.08, old = s / (runs + 0.5), run = far * (0.65 + b / 190) * F.soft(s / runs);
      if (s < 0 || old > 1) { continue; }
      among.push(M.breath(own, { at: this.out(one, (a / 32 - 1) * 0.44, 0.4 + run), up: 0.24 },
        { R: 0.3 + 0.13 * run, thick: 0.62, old, long: 1.7,
        tint: [0.5, 0.48, 0.45], hides: 0.85 }));
    }
    for (let i = 0; i < 22; i++) {
      const own = `${key}/grit/${i}`, [a, b] = F.own(own), turn = (a / 32 - 1) * 0.42;
      for (const p of M.thrown(own, { at: this.out(one, turn, 0.6 + far * 0.5 * b / 64), up: 0.05 }, t - b / 64 * 0.2, { tint: 'dust', spread: 0,
        turn: Math.atan2(one.way![1], one.way![0]) + turn, fast: 8, rise: 2.2, wide: 0.045, lives: 0.7 })) {
          over.push(p); }
    }
    return { ...F.nothing, among: among.sort(F.rows), over };
  }
  // The floor cracks from the middle out, chips leap from it, and a low wall of dust stands up all round and is gone:
  // the near side of it before whoever is there, and the far side behind.
  static shatter(one: Went): Shown {
    const { key, at: [x, y], since: t, far } = one, among: Piece[] = [], over: Piece[] = [], run = F.nears(t, 9);
    for (let i = 0; i < 24; i++) {
      const own = `${key}/wall/${i}`, go = (i + F.part(own)) / 24 * 2 * Math.PI, R = far * (0.1 + 0.9 * run) * (0.55 + 0.5 * F.part(`${own}/out`)), old = t / 0.75;
      if (old > 1) { break; }
      among.push(M.breath(own, { at: [x + Math.cos(go) * R, y + Math.sin(go) * R], up: 0.2 + 0.5 * run * (1 - old) },
        { R: 0.5 + 0.55 * run,
        thick: 0.3, old, tint: [0.5, 0.54, 0.62], hides: 0.7, long: 1.1 }));
    }
    for (let i = 0; i < 30; i++) {
      for (const p of M.thrown(`${key}/chip/${i}`, { at: [x, y], up: 0.1 }, t, { tint: i % 3 ? 'stone' : 'ice', turn: 0, spread: Math.PI,
        fast: far * 1.5, rise: 3.6, wide: 0.06, lives: 0.8 })) { over.push(p); }
    }
    return { ...F.nothing, under: M.pool(key, [x, y], 'cracks', { far: far * 1.1, come: F.nears(t, 14), seen: 1 - F.soft((t - 1.6) / 1.2), t }),
      among: among.sort(F.rows), over };
  }
}

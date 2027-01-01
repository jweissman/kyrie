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
    for (let i = 0; i < 40; i++) {
      // From the hand out to the end of it, as many at every distance as there is room for.
      const own = `${key}/breath/${i}`, [a, b] = F.own(own), goes = 0.5 + (far - 0.7) * ((i + 0.5) / 40) ** 0.6, s = t - b / 64 * 0.05;
      const run = goes * F.nears(s, 13), old = (s - 0.1) / (lasts + 0.8 + b / 80);
      if (s < 0 || old > 1) { continue; }
      among.push(M.breath(own, { at: this.out(one, (a / 32 - 1) * 0.5, run),
        up: 0.5 + 0.35 * b / 64 - 0.25 * Math.max(0, old) },
        { R: 0.26 + 0.14 * run + 0.25 * s, thick: 0.6 * F.soft(s / 0.06), old: Math.max(0, old),
          tint: [0.58, 0.72, 0.9], hides: 0.6, long: 1.25 }));
    }
    for (let i = 0; i < 6; i++) {
      // A few streams in it, no two alike, which are gone before the breath is.
      const own = `${key}/stream/${i}`, [c, d] = F.own(own), turn = ((i + c / 64) / 3 - 1) * 0.42, s = t - d / 64 * 0.16;
      const on = 0.4 * F.soft(s / 0.05) * (1 - F.soft((s - 0.08) / 0.24)), goes = far * (0.45 + 0.45 * F.part(`${own}/far`));
      const line = M.straight({ at: this.out(one, turn, 0.5), up: 0.9 },
        { at: this.out(one, turn * 1.06, 0.6 + goes * F.soft(s / 0.13)), up: 0.45 }, 1);
      for (const p of s > 0 ? M.ray(own, 'cold', line, { wide: [0.06, 0.4], strong: on, t }) : []) { among.push(p); }
    }
    for (let i = 0; i < 34; i++) {
      const own = `${key}/ice/${i}`, [a, b] = F.own(own), turn = (a / 32 - 1) * 0.52, s = t - F.part(`${own}/of`) * 0.16;
      for (const p of M.thrown(own, { at: this.out(one, turn, 0.5), up: 0.9 }, s, { tint: 'ice', turn: Math.atan2(one.way![1], one.way![0]) + turn,
        spread: 0, fast: far * 2.1 * (0.5 + b / 90), rise: 1.1, wide: 0.06, lives: 0.9 })) { over.push(p); }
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
  // Nothing of it can be seen but what it takes with it: a bank of dust that rolls out before it and is torn, and
  // leaves and grit that fly and tumble along the whole of its way; a few threads show how it curls.
  static wind(one: Went): Shown {
    const { key, since: t, lasts, far } = one, among: Piece[] = [], over: Piece[] = [], runs = lasts + 0.15;
    for (let i = 0; i < 34; i++) {
      const own = `${key}/dust/${i}`, [a, b] = F.own(own), lags = (i % 4) / 4, s = t - lags * 0.22, old = s / (runs + 0.7 + b / 100);
      if (s < 0 || old > 1) { continue; }
      const run = far * (1.05 - 0.3 * lags) * F.nears(s, 2.4 / runs), rolls = 0.18 * Math.sin(s * 9 + b);
      among.push(M.breath(own, { at: this.out(one, (a / 32 - 1) * 0.45, 0.5 + run),
        up: 0.3 + 0.1 * run * b / 64 + rolls },
        { R: 0.28 + 0.15 * run, thick: 0.6 * F.soft(s / 0.06), old, long: 1.35, tint: [0.52, 0.47, 0.4], hides: 0.9 }));
    }
    for (const p of this.threads(one, runs)) { among.push(p); }
    for (let i = 0; i < 60; i++) { for (const p of this.blown(one, i, runs)) { over.push(p); } }
    return { ...F.nothing, among: among.sort(F.rows), over };
  }
  private static threads(one: Went, runs: number): Piece[] {
    const { key, since: t, far } = one, out: Piece[] = [];
    for (let i = 0; i < 5; i++) {
      const own = `${key}/thread/${i}`, [a, b] = F.own(own), turn = (i / 2 - 1) * 0.36, u = (t - a / 64 * 0.1) / runs;
      if (u <= 0 || u > 1.2) { continue; }
      const head = far * 1.05 * F.soft(Math.min(1, u) * 0.9 + 0.05), line = Array.from({ length: 10 }, (_, n): Held => {
        const on = Math.max(0.3, head - 2.6 * (1 - n / 9)), curls = 0.15 * Math.sin(on * 1.1 + b) * (0.4 + n / 9);
        return { at: this.out(one, turn + curls / (0.6 + on * 0.5), on),
          up: 0.4 + b / 64 * 0.8 + 0.16 * Math.cos(on * 2.1 + a) };
      });
      for (const p of M.ray(own, 'air', line, { wide: [0.05, 0.2], strong: 0.5 * (1 - F.soft((u - 0.7) / 0.5)), t })) { out.push(p); }
    }
    return out;
  }
  // A leaf, or a bit of grit, that is caught up from where it lay as the wind comes there, tumbles along with it, and
  // comes down.
  private static blown(one: Went, i: number, runs: number): Piece[] {
    const { key, since: t, far } = one, own = `${key}/blown/${i}`, [a, b] = F.own(own), lay = 0.6 + far * 0.75 * b / 64, leaf = i % 3 > 0;
    const s = t - lay / far * runs * 0.7, life = 0.75 + 0.5 * F.part(`${own}/life`);
    if (s < 0 || s > life) { return []; }
    const u = s / life, turn = (a / 32 - 1) * 0.44, off = lay + far * 0.75 * F.nears(s, 3), spins = s * (9 + a / 8) + b;
    const at = this.out(one, turn + 0.08 * Math.sin(s * 7 + a), off),
      up = (0.5 + b / 60) * Math.sin(Math.PI * Math.min(1, u * 1.1)) + 0.04, half = leaf ? 0.13 : 0.07;
    return M.hard({ at, up }, [Math.cos(spins) * half, Math.sin(spins) * half * 0.8], { tint: i % 3 === 1 ? 'leaf' : leaf ? 'dry' : 'dust',
      wide: leaf ? 0.03 + 0.06 * Math.abs(Math.sin(spins * 0.7)) : 0.03, much: Math.min(1, (1 - u) * 4) });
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

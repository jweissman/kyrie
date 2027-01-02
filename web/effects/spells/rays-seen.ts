import type { Effect, Point } from '../effect-types';
import { FireParts as F, type Held, type Shown } from './fire-parts';
import { ManyParts as M, type Went } from './many-parts';
import type { Piece } from './piece';

// What goes straight: Scorching Ray, Ray of Frost, Lightning Bolt and Acid Arrow (DR-737). line: from the hand, or from
// whoever it goes on from, to where it met somebody.
export class RaysSeen {
  private static ends({ line = [] }: Went): readonly [Held, Held, Point] {
    const a = line[0]!, b = line.at(-1)!, far = Math.hypot(b.at[0] - a.at[0], b.at[1] - a.at[1]) || 1;
    return [a, b, [(b.at[0] - a.at[0]) / far, (b.at[1] - a.at[1]) / far]];
  }
  // Out of the hand at once and hard, and burnt through from the hand on; sparks leap back from where it strikes.
  static scorching(one: Went): Shown {
    const { key, since: t, lasts } = one, [a, b, [x, y]] = this.ends(one), among: Piece[] = [], over: Piece[] = [];
    const on = F.soft(t / 0.05) * (1 - F.soft((t - lasts * 0.5) / (lasts * 0.5))), turn = Math.atan2(-y, -x);
    const tail = M.between(a, b, F.soft((t - lasts * 0.45) / (lasts * 0.6)) * 0.9),
      head = M.between(a, b, F.soft(t / 0.07));
    for (const p of M.ray(key, 'fire', M.straight(tail, head), { wide: [0.1, 0.27 + 0.05 * Math.sin(t * 31)], strong: on, t })) {
      among.push(p);
    }
    if (on > 0.02) {
      among.push(F.ball(`${key}/hand`, a, { R: 0.11, long: 0.1, way: [x, -y], flow: t * 6, heat: 1.2, strong: on }));
      among.push(F.ball(`${key}/met`, { at: [b.at[0], b.at[1] + 0.06], up: b.up }, { R: 0.2 + 0.1 * F.soft(t / 0.2), long: 0.25,
        way: [-x, y], flow: t * 7, heat: 1.25, strong: on }));
    }
    for (let i = 0; i < 16; i++) {
      const own = `${key}/spark/${i}`, [c, d] = F.own(own), s = t - F.part(`${own}/of`) * lasts * 0.7, life = 0.25 + d / 190;
      if (s < 0 || s > life) { continue; }
      const go = turn + (c / 32 - 1) * 1.2, fast = 2 + d / 16;
      const [was, now] = [Math.max(0, s - 0.05), s].map((u): Point =>
        [Math.cos(go) * fast * u, (1.2 + c / 20) * u - 7 * u * u - Math.sin(go) * fast * u]) as [Point, Point];
      over.push(F.streak(b, [was, now],
        { wide: 0.04, heat: 1 - 0.6 * s / life, much: 1 - s / life }));
    }
    return { ...F.nothing, among: among.sort(F.rows), over, lights: on < 0.02 ? [] : [F.light(`${key}/a`, b.at, 2.3, 1.1 * on),
      F.light(`${key}/b`, a.at, 1.3, 0.5 * on)] };
  }
  // A line that is held, and goes on through: clear, with two threads about it; ice leaps off it all along, its breath
  // sinks from it, and the floor is rimed below it when it is gone.
  static frost(one: Went): Shown {
    const { key, since: t, lasts } = one, [a, b] = this.ends(one), over: Piece[] = [], under: Piece[] = [];
    const on = F.soft(t / 0.05) * (1 - F.soft((t - lasts + 0.1) / 0.3)), whole = M.off(a, b), run = F.soft(t / 0.1);
    const among = M.ray(key, 'cold', M.straight(a, M.between(a, b, run)), { wide: [0.2, 0.34], strong: on, t });
    for (let i = 0; i < whole * 3; i++) {
      const own = `${key}/ice/${i}`, u = (i + F.part(own)) / (whole * 3), from = M.between(a, b, u);
      for (const p of M.thrown(own, from, t - u * 0.1 - F.part(`${own}/of`) * lasts * 0.8, { tint: 'ice', turn: 0, spread: Math.PI,
        fast: 1.3, rise: 1.3, wide: 0.05, lives: 0.45 })) { over.push(p); }
    }
    for (let i = 0; i < whole * 1.4; i++) {
      const own = `${key}/low/${i}`, u = (i + 0.5) / (whole * 1.4), from = M.between(a, b, u), old = (t - u * 0.1) / (lasts + 0.5);
      if (old <= 0 || old >= 1) { continue; }
      among.push(M.breath(own, { at: from.at, up: from.up * (1 - 0.7 * old) },
        { R: 0.3 + 0.3 * old, thick: 0.34, old, tint: [0.56, 0.72, 0.92], long: 1.4 }));
      for (const p of M.pool(own, from.at, 'frost', { far: 0.42, come: F.soft(t * 3 - u), seen: 0.55 * (1 - F.soft((t - lasts - 0.3) / 0.8)), t })) { under.push(p); }
    }
    const lights = [0.3, 0.8].flatMap((u, i) => this.light(`${key}/${i}`, 'light of cold', [M.between(a, b, u).at, 2, 0.5 * on]));
    return { under, among: among.sort(F.rows), over, lights };
  }
  private static light(key: string, substance: string, [at, reach, bright]: readonly [Point, number,
    number]): Effect[] {
    return bright < 0.02 ? [] : [{ key, at, substance, shape: 'none', size: 1, reach, bright }];
  }
  // All of its way at once, as it is, and then thinner; it shifts a little as it goes, with lesser ones off it to
  // either side, and soot where stone threw it back.
  static lightning(one: Went): Shown {
    const { key, since: t, lasts, line = [] } = one, on = (1 - F.soft(t / lasts)) * F.soft((t + 0.02) / 0.03);
    const among: Piece[] = [], lights: Effect[] = [], under: Piece[] = [], over: Piece[] = [];
    // What is left of it pales to nothing.
    const thread = 0.25 * (1 - F.soft((t - lasts) / 0.25));
    for (let i = 1; i < line.length; i++) {
      const a = line[i - 1]!, b = line[i]!, own = `${key}/${i}`, whole = this.jagged(own, [a, b], t, 0.34);
      for (const p of M.ray(own, 'lightning', whole, { wide: 0.4 * (0.4 + 0.6 * on), strong: thread + on, t })) { among.push(p); }
      for (let n = 0; n < 4; n++) { for (const p of this.forks(`${own}/${n}`, whole, { t, on })) { among.push(p); } }
      const mid = M.between(a, b, 0.5).at;
      for (const at of [mid, b.at]) { for (const l of this.light(`${own}/${at.join()}`, 'light of lightning', [at, 2.6, 0.9 * on])) { lights.push(l); } }
      if (i === line.length - 1) { continue; }
      for (let n = 0; n < 9; n++) {
        for (const p of M.thrown(`${own}/chip/${n}`, b, t, { tint: 'stone', turn: Math.atan2(a.at[1] - b.at[1], a.at[0] - b.at[0]),
          spread: 1.4, fast: 3, rise: 2.4, wide: 0.05, lives: 0.6 })) { over.push(p); }
      }
    }
    return { under, among: among.sort(F.rows), over, lights };
  }
  private static jagged(key: string, [a, b]: readonly [Held, Held], t: number, wide: number): Held[] {
    const line = M.straight(a, b, 0.42), [dx, dy] = [b.at[0] - a.at[0], b.at[1] - a.at[1]],
      far = Math.hypot(dx, dy) || 1;
    const step = t / 0.11, n = Math.floor(step), u = F.soft(step - n);
    return line.map(({ at: [x, y], up }, i) => {
      if (!i || i === line.length - 1) { return { at: [x, y], up }; }
      const [c, d] = F.own(`${key}/${i}/${n}`), [e, f] = F.own(`${key}/${i}/${n + 1}`);
      const off = ((c + (e - c) * u) / 32 - 1) * wide, high = ((d + (f - d) * u) / 32 - 1) * wide * 0.7;
      return { at: [x - dy / far * off, y + dx / far * off], up: Math.max(0.1, up + high) };
    });
  }
  // A lesser one, which leaves it somewhere on its way and goes to the floor.
  private static forks(key: string, whole: readonly Held[], { t, on }: { t: number; on: number }): Piece[] {
    const [a, b] = F.own(key), from = whole[Math.floor(a / 64 * (whole.length - 2)) + 1]!, next = whole.at(-1)!;
    const way = Math.atan2(next.at[1] - from.at[1], next.at[0] - from.at[0]) + (b > 32 ? 1 : -1) * (0.5 + a / 90),
      far = 0.9 + b / 40;
    const to: Held = { at: [from.at[0] + Math.cos(way) * far, from.at[1] + Math.sin(way) * far], up: 0.05 };
    return M.ray(key, 'lightning', this.jagged(key, [from, to], t, 0.24), { wide: 0.13 * on, strong: on * (1 - F.soft(t / 0.3)), t });
  }
  private static lobbed([a, b]: readonly [Held, Held], u: number): Held {
    const p = M.between(a, b, u);
    return { ...p, up: p.up + 0.55 * Math.sin(Math.PI * u) };
  }
  // A clot of it, thrown in a low arc with its tail behind; it breaks upon whoever it meets, and smokes there.
  static acid(one: Went): Shown {
    const { key, since: t, lasts } = one, [a, b] = this.ends(one), among: Piece[] = [], over: Piece[] = [];
    if (t < lasts) {
      const u = t / lasts, from = Math.max(0, u - 0.42),
        line = Array.from({ length: 7 }, (_, i) =>
        this.lobbed([a, b], from + (u - from) * i / 6));
      for (const p of M.ray(key, 'acid', line, { wide: [0.1, 0.46], strong: 1, t })) { among.push(p); }
    }
    const s = t - lasts;
    for (let i = 0; i < 22 && s > 0; i++) {
      for (const p of M.thrown(`${key}/drop/${i}`, b, s, { tint: 'acid', turn: 0, spread: Math.PI, fast: 2.8, rise: 2.8, wide: 0.08,
        lives: 0.6 })) { over.push(p); }
    }
    for (let i = 0; i < 2 && s > 0 && s < 1; i++) {
      among.push(M.breath(`${key}/fume/${i}`, { at: [b.at[0] + (i - 0.5) * 0.3, b.at[1]], up: b.up + s * 0.7 },
        { R: 0.3 + 0.3 * s, thick: 0.5, old: s, tint: [0.34, 0.44, 0.16], hides: 0.8 }));
    }
    return { under: s > 0 ? M.pool(`${key}/pool`, [b.at[0], b.at[1] + 0.05], 'acid', { far: 0.62, come: F.nears(s, 9), seen: 1 - F.soft((s - 1.4) / 1),
      t: s }) : [], among, over, lights: this.light(key, 'light of acid', [t < lasts ? M.between(a, b, t / lasts).at : b.at, 1.7,
        0.6 * (1 - F.soft(s / 0.5))]) };
  }
}

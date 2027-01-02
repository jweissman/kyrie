import type { Effect, Point } from '../effect-types';
import { FireParts as F, type Held, type Shown } from './fire-parts';
import { ManyParts as M, type Slid, type Went } from './many-parts';
import { Flame } from './flame';
import type { Piece } from './piece';

// What lies upon a place for a while: Ice Storm and Grease (DR-737).
export class GroundsSeen {
  // Hail out of the dark above, large and small, slantwise; each splinters where it strikes, and the floor is white
  // under it.
  static ice(one: Went): Shown {
    const { key, at, since: t, lasts, far, gone } = one, over: Piece[] = [], among: Piece[] = [], comes = 0.35;
    const left = gone === undefined ? 1 : 1 - F.soft(gone / 1.6), until = gone === undefined ? t : t - gone;
    for (let i = 0; i < 56; i++) {
      const own = `${key}/${i}`, every = 0.62 + 0.3 * F.part(own), from = F.part(`${own}/of`) * every;
      const n = Math.floor((t - from) / every), born = from + n * every, s = t - born;
      if (n < 0 || born > until || born > lasts) { continue; }
      for (const p of this.stone(`${own}/${n}`, one, { s, large: i % 6 === 0 })) { (p.of === 'mist' ? among : over).push(p); }
    }
    for (let i = 0; i < 9; i++) {
      const [a, b] = F.own(`${key}/low/${i}`), go = i * 2.4, R = far * Math.sqrt((i + 0.5) / 9), old = 0.35 + 0.25 * Math.sin(t * 0.9 + a);
      const on = F.soft((t - comes) / 0.6) * left;
      if (on > 0.02) {
        among.push(M.breath(`${key}/low/${i}`, { at: [at[0] + Math.cos(go) * R + 0.3 * Math.sin(t * 0.7 + b), at[1] + Math.sin(go) * R], up: 0.2 },
          { R: 0.85, thick: 0.34 * on, old, tint: [0.56, 0.68, 0.84], hides: 0.7, long: 1.5 }));
      }
    }
    return { under: M.pool(key, at, 'frost', { far, come: F.soft((t - comes * 0.6) / 1.2), seen: 0.85 * left, t }), among: among.sort(F.rows), over,
      lights: this.light(key, at, 0.4 * F.soft((t - comes) / 0.4) * left) };
  }
  private static light(key: string, at: Point, bright: number): Effect[] {
    return bright < 0.02 ? [] : [{ key, at, substance: 'light of cold', shape: 'none', size: 1, reach: 3.6, bright }];
  }
  // One stone of it: down in a fifth of a second, and then in splinters.
  private static stone(key: string, { at: [x, y], far }: Went, { s, large }: { s: number; large: boolean }): Piece[] {
    const [a, b] = F.own(key), R = far * Math.sqrt(a / 64), go = b / 64 * 2 * Math.PI, falls = 0.2, from = 5.5;
    const at: Point = [x + Math.cos(go) * R, y + Math.sin(go) * R], wide = large ? 0.15 : 0.055;
    if (s < falls) {
      const [now, was] = [s / falls, s / falls - 0.12].map((u): Held => ({ at: [at[0] - 0.9 * (1 - u), at[1]],
        up: from * (1 - u) })) as [Held, Held];
      return M.hard(now, [was.at[0] - now.at[0], was.up - now.up], { tint: 'ice', wide, much: Math.min(1, s * 14) });
    }
    const out: Piece[] = [], t = s - falls;
    for (let i = 0; i < (large ? 5 : 2); i++) {
      for (const p of M.thrown(`${key}/${i}`, { at, up: 0.05 }, t, { tint: 'ice', turn: 0, spread: Math.PI, fast: large ? 2.6 : 1.5, rise: 1.9,
        wide: wide * 0.5, lives: 0.35 })) { out.push(p); }
    }
    if (large && t < 0.4) {
      out.push(M.breath(`${key}/burst`, { at, up: 0.15 }, { R: 0.3 + t, thick: 0.6, old: t / 0.4, tint: [0.72, 0.84, 1], long: 1.3 }));
    }
    return out;
  }
  // It falls as a clot, runs out over the floor and lies there, a thin slick that shines; and whoever slides in it
  // leaves a smear, with drops of it before them. When it burns, fire runs over it from where it
  // came, and leaves it black.
  static grease(one: Went): Shown {
    const { key, at, since: t, far, gone, burnt, lit, slid = [] } = one, over: Piece[] = [];
    const comes = F.nears(t - 0.12, 6);
    for (let i = 0; i < 14; i++) {
      const go = F.own(`${key}/clot/${i}`)[0] / 64 * 2 * Math.PI;
      for (const p of M.thrown(`${key}/clot/${i}`, { at, up: 0.1 }, t - 0.08, { tint: 'grease', turn: go, spread: 0.3, fast: far * 0.9, rise: 3,
        wide: 0.07, lives: 0.6 })) { over.push(p); }
    }
    const left = gone === undefined ? 1 : 1 - F.soft((gone - (burnt ? 0.5 : 0)) / 0.9);
    const under = M.pool(key, at, 'grease', { far, come: comes, seen: left, t, ...lit && { lit } });
    for (const s of slid) { for (const p of this.smear(s)) { (p.of === 'ray' ? under : over).push(p); } }
    return gone !== undefined && burnt ? this.burns(one, under, { gone, burnt }) : { ...F.nothing, under, over };
  }
  private static smear({ key, from, to, since, left }: Slid): Piece[] {
    const [dx, dy] = [to[0] - from[0], to[1] - from[1]], far = Math.hypot(dx, dy);
    if (far < 0.1) { return []; }
    const line = Array.from({ length: 7 }, (_, i): Held =>
      ({ at: [from[0] + dx * i / 6, from[1] + dy * i / 6], up: 0 }));
    const out = M.ray(`${key}/smear`, 'smear', line, { wide: 0.24, strong: left, t: since });
    for (let i = 0; i < 9; i++) {
      for (const p of M.thrown(`${key}/drop/${i}`, { at: [from[0] + dx * i / 12, from[1] + dy * i / 12], up: 0.05 },
        since - i * 0.03, { tint: 'grease', turn: Math.atan2(dy, dx), spread: 0.9, fast: 3, rise: 1.5, wide: 0.045,
          lives: 0.4 })) { out.push(p); }
    }
    return out;
  }
  private static burns({ key, at, far, burns = 0 }: Went, under: Piece[],
    { gone, burnt }: { gone: number; burnt: Point }): Shown {
    // As many flames as it has room for; and what burns on burns lower.
    const many = Math.max(8, Math.min(26, Math.round(4.4 * far * far)));
    const low = burns ? 0.4 * F.soft((gone - 0.5) / 0.6) : 0;
    const among: Piece[] = [], reach = Math.hypot(at[0] - burnt[0], at[1] - burnt[1]) || 1,
      near = Math.min(reach, far) / reach;
    const from: Point = [at[0] + (burnt[0] - at[0]) * near, at[1] + (burnt[1] - at[1]) * near];
    for (let i = 0; i < many; i++) {
      const own = `${key}/flame/${i}`, [a, b] = F.own(own), go = i * 2.39996, R = far * Math.sqrt((i + 0.5) / many) * 0.95;
      const place: Point = [at[0] + Math.cos(go) * R, at[1] + Math.sin(go) * R],
        s = gone - Math.hypot(place[0] - from[0], place[1] - from[1]) / 9;
      const strong = F.soft(s / 0.14) * (1 - F.soft((s - burns - 0.7 - a / 100) / 0.6));
      const tall = (0.55 + b / 90) * (1 - low);
      if (strong > 0.02) {
        among.push(Flame.at(own, { at: place, up: 0 },
          { wide: 0.4 * (1 - low / 3), high: tall, strong, t: s + a, sparks: i % 4 ? 0 : 1 }));
      }
    }
    under.push({ of: 'fireFloor', at, box: [-far * 1.3, -far * 1.3, far * 1.3, far * 1.3], form: [0, far, Math.max(0, 1 - gone / (2.4 + burns)), 0.75],
      self: [...F.own(key), gone, F.soft(gone / 0.5) * (1 - F.soft((gone - burns - 2.6) / 1.4))] });
    const on = F.soft(gone / 0.15) * (1 - F.soft((gone - burns - 0.8) / 0.9));
    return { under, among: among.sort(F.rows), over: [], lights: on > 0.02 ? [F.light(key, at, far * 1.2,
      1.2 * on)] : [] };
  }
}

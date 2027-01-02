import { FireParts as F, type Held, type Shown } from './fire-parts';
import { GroundsSeen } from './grounds-seen';
import { ManyParts as M, type Went } from './many-parts';
import type { Piece } from './piece';

// A flask that is thrown (DR-759): it turns over in the air, with drops of what is in it behind it; breaks, and its
// shards leap; and what was in it lies there as grease does, and burns so.
export class FlaskSeen {
  // How high it goes at the most, for how far it is thrown.
  private static readonly high = 0.16;
  // How much longer it burns than grease does, as the rules have it (HallVessel.burning).
  private static readonly burns = 1.4;
  private static flies([a, b]: readonly [Held, Held], u: number): Held {
    const { at, up } = M.between(a, { ...b, up: 0.1 }, u);
    const rise = this.high * Math.hypot(b.at[0] - a.at[0], b.at[1] - a.at[1]);
    return { at, up: up + 4 * rise * u * (1 - u) };
  }
  static draws(one: Went): Shown {
    const { key, at, since: t, lasts, line = [] } = one, s = t - lasts, ends = [line[0]!, line.at(-1)!] as const;
    if (s < 0) { return { ...F.nothing, over: this.thrown(key, ends, t / lasts) }; }
    const lies = GroundsSeen.grease({ ...one, since: s, burns: this.burns }), shards: Piece[] = [];
    for (let i = 0; i < 9; i++) {
      for (const p of M.thrown(`${key}/shard/${i}`, { at, up: 0.12 }, s, { tint: 'dry', turn: 0, spread: Math.PI, fast: 2.4, rise: 2.6,
        wide: 0.07, lives: 0.8 })) { shards.push(p); }
    }
    return { ...lies, over: [...lies.over, ...shards] };
  }
  private static thrown(key: string, ends: readonly [Held, Held], u: number): Piece[] {
    const now = this.flies(ends, u), turn = u * 14, out: Piece[] = [];
    for (let i = 1; i < 6 && u > i * 0.07; i++) {
      const { at, up } = this.flies(ends, u - i * 0.07), [a] = F.own(`${key}/drip/${i}`);
      for (const p of M.hard({ at, up: up - i * 0.03 }, [0, 0.05 + a / 900], { tint: 'grease', wide: 0.05, much: 1 - i / 7 })) { out.push(p); }
    }
    // The belly of it, and its neck, one about the other.
    const neck: Held = { at: [now.at[0] + Math.cos(turn) * 0.13, now.at[1]], up: now.up + Math.sin(turn) * 0.13 };
    for (const p of M.hard(now, [Math.cos(turn) * 0.05, Math.sin(turn) * 0.05], { tint: 'dry', wide: 0.17, much: 1 })) { out.push(p); }
    for (const p of M.hard(neck, [Math.cos(turn) * 0.1, -Math.sin(turn) * 0.1], { tint: 'dry', wide: 0.08, much: 1 })) { out.push(p); }
    return out;
  }
}

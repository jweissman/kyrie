import type { Effect, Point } from '../effect-types';
import { FireParts as F, type Shown } from './fire-parts';
import { GlobeShape, type OnGlobe, type PaneOf } from './globe-shape';
import type { Four, Piece } from './piece';

// A spell that died on it: where on the ball that was, the colour of it, each part of one, and how many seconds since.
export interface Stain { key: string; at: OnGlobe; colour: readonly [number, number, number]; since: number }
// A globe at a moment: whose it is, and where they stand; how large, in squares; how clear it is, and how much of it
// has risen, from 0 to 1; what has died on it, the last first; and how many seconds since it broke, once it has.
export interface Globed { key: string; at: Point; far: number; clear: number; rises: number; stains: readonly Stain[];
  broke?: number; strong?: number }

// A Globe of Invulnerability (DR-735, OR-14363): a great ball of leaded panes that people walk through, and that a
// spell dies on, leaving its colour in the pane that it struck. A function of what it is just now and of nothing else.
export class Globe {
  // For how long a pane keeps its colour, and the last part of that in which it pales; how long flecks fly; and for how
  // long it is seen to fall when it breaks.
  static readonly lasts = { stains: 7, pales: 2.5, flecks: 0.5, breaks: 1.1 } as const;
  static at(one: Globed): Shown {
    const { broke, rises } = one;
    if (rises <= 0 || (broke ?? 0) > this.lasts.breaks) { return F.nothing; }
    const among = broke === undefined ? [this.half(one, -1), this.half(one, 1)] : this.falls(one, broke);
    return { under: [], over: one.stains.flatMap(s => this.flecks(one, s)),
      among: [...among, ...one.stains.flatMap(s => this.stained(one, s))].sort(F.rows), lights: this.lights(one) };
  }
  // The side away from the eye is behind whoever stands in it, and the other before them.
  private static row({ at: [, y], far }: Globed, side: number): number { return y + side * far; }
  private static half(one: Globed, side: number): Piece {
    const { at, far, clear, rises, strong = 1, key, stains: [a, b] } = one, wide = far + 0.1;
    return { of: 'globeBody', at, row: this.row(one, side), box: [-wide, -wide, wide, far * 1.13 + 0.1],
      stood: [F.own(key)[0], 0, strong],
      form: [far, side, clear, rises], turned: this.blow(a), self: this.blow(b) };
  }
  private static blow(s?: Stain): Four { return s ? [...s.at, s.since, 1] : [0, 0, 9, 0]; }
  // A pane by itself, wherever it is now.
  private static pane(one: Globed, of: PaneOf, more: Pick<Piece, 'turned' | 'self'> & { off?: Point }): Piece[] {
    const { at: [x, y], far } = one, { off: [aside, up] = [0, 0], ...rest } = more, edge = GlobeShape.edge(of);
    const all = edge.map(p => GlobeShape.put(p, far));
    const box = all.reduce<[number, number, number, number]>(([l, d, r, u], [px, py]) =>
      [Math.min(l, px - 0.1), Math.min(d, py - 0.1), Math.max(r, px + 0.1), Math.max(u, py + 0.1)], [9, 9, -9, -9]);
    return [-1, 1].filter(side => [...edge, GlobeShape.middle(of)].some(p => GlobeShape.near(p) === side > 0))
      .map(side => ({ of: 'globePane', at: [x + aside, y], up, row: this.row(one, side) + 0.001, box,
        form: [far, side, ...of], ...rest }));
  }
  private static stained(one: Globed, { at, colour, since }: Stain): Piece[] {
    const { lasts: { stains, pales } } = this, left = F.soft((stains - since) / pales);
    if (left <= 0 || one.broke !== undefined) { return []; }
    return this.pane(one, GlobeShape.of(at), { turned: [...colour, since],
      self: [...at, 0.9 * left * (one.strong ?? 1), Math.exp(-since * 2)] });
  }
  // Every pane goes its own way, those at the crown first, out a little and down, and pales.
  private static falls(one: Globed, broke: number): Piece[] {
    const { far, stains, strong = 1 } = one, { lasts: { breaks, stains: keeps } } = this;
    const had = new Map(stains.filter(s => s.since < keeps).map(s => [GlobeShape.of(s.at).join(), s.colour]));
    return GlobeShape.all.flatMap(of => {
      const mid = GlobeShape.middle(of), own = F.part(`${one.key}/${of.join()}`), s = Math.max(0, broke - 0.22 * own);
      const left = 1 - F.soft((s - 0.25) / (breaks - 0.5)), [x] = GlobeShape.put(mid, far), colour = had.get(of.join());
      if (left <= 0) { return []; }
      return this.pane(one, of, { off: [x * 0.5 * F.nears(s, 5), 0.9 * s - 3.4 * s * s],
        turned: [...colour ?? [0.55, 0.7, 1], 9],
        self: [...mid, left * strong * (colour ? 0.9 : 0.5), Math.exp(-broke * 6)] });
    });
  }
  // What is left of the spell: bits of its colour that run along the glass and go out.
  private static flecks({ at, far, broke }: Globed, { key, at: on, colour: [r, g, b], since }: Stain): Piece[] {
    const { lasts: { flecks } } = this;
    if (since > flecks || broke !== undefined) { return []; }
    return Array.from({ length: 16 }, (_, i): Piece => {
      const [a, c] = F.own(`${key}/${i}`), turn = a / 64 * 2 * Math.PI, out = F.nears(since, 7) * (0.35 + c / 64) / far;
      const to: OnGlobe = [on[0] + Math.cos(turn) * out / Math.max(0.3, Math.cos(on[1])),
        Math.max(0.02, on[1] + Math.sin(turn) * out)];
      const [x, up] = GlobeShape.put(to, far), [x0, up0] = GlobeShape.put(on, far);
      const long = Math.hypot(x - x0, up - up0) || 0.01;
      const wide = 0.05 + 0.12 * (1 - since / flecks);
      return { of: 'globeFleck', at: [at[0] + x, at[1]], up, box: [-wide, -0.022, wide, 0.022], way: [(x - x0) / long, (up - up0) / long],
        form: [r, g, b, 1 - since / flecks] };
    });
  }
  private static lights(one: Globed): Effect[] {
    const { key, at: [x, y], far, clear, rises, strong = 1, stains, broke = 0 } = one;
    const left = strong * Math.exp(-broke * 4);
    const all: Effect[] = [{ key: `${key}/light`, at: [x, y], substance: 'force', shape: 'none', size: 1, reach: far * 2,
      bright: (0.04 + 0.12 * clear) * rises * left }];
    for (const s of stains) {
      const out = Math.cos(s.at[1]) * far, bright = 1.1 * Math.min(1, s.since * 30) * Math.exp(-s.since * 6) * left;
      if (bright > 0.01) { all.push({ key: `${s.key}/light`, at: [x + out * Math.cos(s.at[0]), y + out * Math.sin(s.at[0])],
        substance: s.colour[0] > s.colour[2] ? 'light of fire' : 'force', shape: 'none', size: 1, reach: far * 1.8, bright }); }
    }
    return all;
  }
}

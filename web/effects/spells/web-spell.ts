import type { Effect, Point } from '../effect-types';
import { FireParts as F, type Held, type Shown } from './fire-parts';
import { Flame } from './flame';
import type { Piece } from './piece';
import { WebHung, type Hung, type Pair, type Rope } from './web-hung';

// Somebody in it: where, how wide and how tall they are, and for how many seconds it has had them. apart: whether they
// are past an edge from it, so that no rope goes to them but those about them. tied: a rope is about their feet and
// their arms, with the rest of them to be seen, and nothing else holds them.
export interface Caught { key: string; at: Point; round: number; tall: number; since: number; apart?: boolean;
  tied?: boolean }
// gone: for how many seconds it has been going, if it is, and fire: the place that fire came to it from, if one did.
export interface Webbed extends Hung { caught: readonly Caught[]; gone?: number; fire?: Point | undefined }
type Out = Record<'under' | 'among', Piece[]>;

// Web, made by hand (DR-733): thick ropes flung from knot to knot in the air, and from there to whatever wall or pillar
// is near, or else to the floor. They sag, bind whoever is held and go with them as they pull; they part and fall, or
// fire runs along them from where it came.
export class WebSpell {
  // How long it takes to be gone, in seconds, where it is torn and where it burns.
  static readonly times = { parts: 0.9, burns: 2 } as const;
  // How fast fire runs along it, in squares in a second; and in how many lengths a rope is laid.
  private static readonly pace = 7;
  private static readonly nodes = 6;
  static over({ gone = 0, fire }: Pick<Webbed, 'gone' | 'fire'>): boolean {
    return gone > (fire ? this.times.burns : this.times.parts) + 0.6;
  }
  // t: how long since it was flung, in seconds.
  static at(web: Webbed, t: number): Shown {
    const out: Out = { under: [], among: [] }, moved = this.pulled(web, t),
      rests = t > this.rests && web.gone === undefined;
    for (const rope of web.ropes) {
      const now = this.taut(rope, moved);
      const stirs = this.stirs(web, rope, t);
      if (rests && now === rope && stirs < 0.04) { this.kept(rope, out, to => { this.drawn(web, rope, 9, to); });
      } else {
        this.drawn(web, { ...now, stirs }, t, out);
      }
    }
    for (const [i, pair] of web.films.entries()) {
      const now: Pair = [this.taut(pair[0], moved), this.taut(pair[1], moved)],
        alike = now[0] === pair[0] && now[1] === pair[1];
      if (rests && alike) { this.kept(pair, out, to => { this.film(web, pair, [9, i], to.among); }); } else {
        this.film(web, now, [t, i], out.among);
      }
    }
    for (const one of web.caught) { for (const p of this.binds(web, one, t)) { out.among.push(p); } }
    return { under: out.under, among: out.among.sort(F.rows), over: [], lights: this.lights(web) };
  }
  // After so many seconds it hangs still, and what nobody pulls at is reckoned once for as long as it does.
  private static readonly rests = 3;
  private static readonly hangs = new WeakMap<Rope | Pair, Out>();
  private static kept(one: Rope | Pair, out: Out, draws: (to: Out) => void): void {
    const kept = this.hangs.get(one) ?? { under: [], among: [] };
    if (!this.hangs.has(one)) { draws(kept); this.hangs.set(one, kept); }
    for (const p of kept.under) { out.under.push(p); }
    for (const p of kept.among) { out.among.push(p); }
  }
  // Where the knots are that somebody held pulls at: nearer to them, and by jerks.
  private static pulled({ knots, caught, gone }: Webbed, t: number): ReadonlyMap<Held, Held> {
    const out = new Map<Held, Held>();
    for (const one of gone === undefined ? caught : []) {
      if (one.apart) { continue; }
      const { at: [x, y], tall, since } = one, high = tall * 0.55, pull = this.pull(one, t);
      for (const [i, knot] of WebHung.near({ at: [x, y], up: high }, knots).slice(0, 2).entries()) {
        if (i && since > this.snaps(one)) { continue; }
        const { at, up } = out.get(knot) ?? knot;
        out.set(knot, { at: [at[0] + (x - at[0]) * pull, at[1] + (y - at[1]) * pull], up: up + (high - up) * pull });
      }
    }
    return out;
  }
  // How much of the way to them one has pulled a knot.
  private static pull(one: Caught, t: number): number { return F.soft(one.since / 0.3) * (0.22 + 0.2 * this.jerk(one,
    t)); }
  // How much a rope sways, from 0 to 1: the more, the nearer it is to whoever struggles.
  private static stirs({ caught, gone }: Webbed, { from, to }: Rope, t: number): number {
    const x = (from.at[0] + to.at[0]) / 2, y = (from.at[1] + to.at[1]) / 2;
    let most = 0;
    for (const { key, at, since } of gone === undefined ? caught : []) {
      const far = Math.max(0, Math.hypot(at[0] - x, at[1] - y) - 0.4), b = F.own(`pull/${key}`)[1];
      most = Math.max(most, F.soft(since / 0.3) * (0.5 + 0.5 * Math.sin(t * 2.3 + b)) * Math.exp(-far / 1.1));
    }
    return most;
  }
  // How hard one pulls now, from 0 to 1: in bursts of a few jerks, with rests between.
  private static jerk({ key }: Caught, t: number): number {
    const [a, b] = F.own(`pull/${key}`);
    return Math.max(0, Math.sin(t * 2.3 + b)) * (0.5 + 0.5 * Math.sin(t * 15 + a));
  }
  // After how many seconds the second of the ropes that somebody is held by snaps.
  private static snaps({ key }: Caught): number { return 1 + 1.4 * F.part(`snap/${key}`); }
  private static taut(rope: Rope, moved: ReadonlyMap<Held, Held>): Rope {
    const from = moved.get(rope.from), to = moved.get(rope.to);
    return from || to ? { ...rope, from: from ?? rope.from, to: to ?? rope.to, sag: rope.sag * 0.55 } : rope;
  }
  private static drawn(web: Webbed, rope: Rope & { stirs?: number }, t: number, out: Out): void {
    const { gone = 0, fire } = web, { from: { at: [x, y] }, to: { at: [u, v] }, own: [a, b] } = rope;
    // What is torn, or burnt through, parts in the middle, and its two ends fall.
    const torn = Math.max(0, fire ? this.burnt(web, [(x + u) / 2, (y + v) / 2]) - 0.25 : gone - b / 64 * 0.4);
    const parts: Point[] = torn > 0 ? [[0, 0.5], [1, 0.5]] : [[0, F.soft((t - rope.flung) / 0.2)]];
    const much = torn > 0 && !fire ? 1 - F.soft((torn - 0.45) / 0.5) : 1;
    for (const [from, to] of much > 0 ? parts : []) {
      if (from === to) { continue; }
      const line = Array.from({ length: this.nodes + 1 }, (_, i) =>
        this.place(rope, from + (to - from) * i / this.nodes, { t, torn, free: i / this.nodes }));
      const ages = line.map(({ at }) => this.burnt(web, at));
      this.lies({ ...rope, frays: rope.frays || torn > 0 }, line, { ages, much, out });
      if (fire) { this.flames(`${web.key}/${a}/${b}`, line, ages, out.among); }
    }
  }
  // For how long it has burnt at a place, in seconds; well below nothing, where no fire came to it.
  private static burnt({ gone = 0, fire }: Webbed, [x, y]: Point): number {
    return fire ? gone - Math.hypot(x - fire[0], y - fire[1]) / this.pace : -9;
  }
  // One film, which is there once its ropes are, and gone as soon as they part.
  private static film(web: Webbed, [a, b]: Pair, [t, own]: Point, out: Piece[]): void {
    const torn = web.fire ? 0 : web.gone ?? 0, much = F.soft((t - a.flung - 0.18) / 0.3) * (1 - F.soft(torn / 0.25));
    if (much <= 0) { return; }
    const line: Held[] = [], how = { t, torn: 0, free: 0 }, { laid } = a; let wide = 0;
    for (const u of [0, 0.24, 0.48, 0.72]) {
      const p = this.place(a, u, how), q = this.place(b, u, how);
      line.push({ at: [(p.at[0] + q.at[0]) / 2, (p.at[1] + q.at[1]) / 2], up: (p.up + q.up) / 2 });
      wide = Math.hypot(p.at[0] - q.at[0], p.at[1] - p.up - q.at[1] + q.up) / 2;
    }
    const [knot, end] = [line[0]!, line[3]!], from = this.burnt(web, knot.at), to = this.burnt(web, end.at);
    if (from > 0.5 && to > 0.5) { return; }
    out.push({ of: 'webSilk', at: knot.at, row: this.row(knot, end, a.laid) - 0.01, box: [0, 0, 0, 0], line,
      wides: [0.02, wide], form: [0, WebHung.off(knot, end), much, own * 3.7],
      turned: [from, to, 0, 0], ...laid && { laid } });
  }
  // Where a part of a rope is. free: how near that is to an end that has come loose.
  private static place({ from, to, sag, flung, stirs = 0, own: [a, b] }: Rope & { stirs?: number }, u: number,
    { t, torn, free }: { t: number; torn: number; free: number }): Held {
    const s = Math.max(0, t - flung), hangs = Math.sin(Math.PI * u), tugs = Math.exp(-s * 4.5) * Math.sin(s * 26);
    const up = from.up + (to.up - from.up) * u - hangs * sag * (1 - 1.5 * Math.exp(-s * 5)) + hangs * 0.2 * tugs;
    const sways = hangs * (0.1 * Math.exp(-s * 2.5) + 0.17 * stirs) * Math.sin(t * (4 + a / 32) + b - u * 2);
    // It lies to one side and the other of the straight way, as far as it is slack.
    const [dx, dy] = [to.at[0] - from.at[0], to.at[1] - from.at[1]],
      slack = Math.sin(2 * Math.PI * u) * sag * (b / 32 - 1);
    const long = Math.hypot(dx, dy) || 1, aside = 0.45 * slack / long;
    return { at: [from.at[0] + dx * u + sways - dy * aside, from.at[1] + dy * u + dx * aside],
      up: this.above(up + 0.6 * sways - free * 5 * torn * torn) };
  }
  // So high, but never under the floor, on which it comes to lie with no sharp bend.
  private static above(up: number): number { return 0.02 + (up + Math.sqrt(up * up + 0.03)) / 2; }
  // Its lengths, by rows of the floor, and the shade beneath.
  private static lies({ wide, own: [, b], from, to, frays, laid }: Rope, line: readonly Held[], { ages, much, out }:
  { ages: readonly number[]; much: number; out: Out }): void {
    if (ages.every(age => age > 0.55)) { return; }
    const long = WebHung.off(from, to) * 1.05, each = long / this.nodes, box = [0, 0, 0, 0] as const;
    for (let i = 0; i < this.nodes; i += 2) {
      const part = line.slice(i, i + 3), [before, after] = [line[i - 1], line[i + 3]];
      const form = [i * each, (i + 2) * each, much, b] as const, turned = [ages[i]!, ages[i + 2]!, frays ? 1 : 0,
        long] as const;
      const [w, x] = [i ? 0.5 * wide : wide, i + 2 < this.nodes ? 0.5 * wide : wide];
      const row = this.row(part[0]!, part[2]!, laid);
      const on = { at: part[1]!.at, box, ...laid && { laid } };
      out.among.push({ of: 'webSilk', ...on, row, line: part, wides: [w, x], turns: [before, after], form, turned });
      out.under.push({ of: 'webShade', ...on, line: part.map(this.floored), wides: [w * 1.3, x * 1.3], form, turned,
        turns: [before && this.floored(before), after && this.floored(after)] });
    }
  }
  // Behind whoever stands at the further end of it; but what lies on the ground is before all the floor that it is on.
  private static row(a: Held, b: Held, laid?: true): number {
    return laid ? Math.max(a.at[1], b.at[1]) + 0.1 : Math.min(a.at[1], b.at[1]) - 0.05;
  }
  private static floored(this: void, { at: [x, y], up }: Held): Held {
    return { at: [x + up * 0.16, y + up * 0.1], up: 0 };
  }
  // Small flames where the fire is on a rope now.
  private static flames(key: string, line: readonly Held[], ages: readonly number[], out: Piece[]): void {
    for (const [i, { at, up }] of line.entries()) {
      const age = ages[i]!, strong = F.soft((age + 0.06) / 0.1) * (1 - F.soft((age - 0.3) / 0.5));
      if (i % 2 || strong < 0.02) { continue; }
      const [a, b] = F.own(`${key}/${i}`), tall = 0.4 + 0.4 * a / 64;
      out.push(Flame.at(`${key}/${i}`, { at, up: up - 0.05, row: at[1] + 0.04 },
        { wide: 0.16, high: tall, strong, t: age + a, sparks: b > 48 ? 1 : 0 }));
    }
  }
  // Ropes about somebody, and from them to the two knots that are nearest, of which the second snaps in time; they jerk
  // as whoever is held pulls, and burn with the rest.
  private static binds(web: Webbed, caught: Caught, t: number): Piece[] {
    const { key, gone, fire } = web, { key: own, at: [x, y], round, tall, since } = caught, out: Piece[] = [];
    const come = F.soft(since / 0.25), much = gone === undefined || fire ? 1 : 1 - F.soft(gone / 0.3), b = F.own(`${key}/${own}`)[1];
    const age = this.burnt(web, [x, y]), pulls = 0.05 * this.jerk(caught, t);
    if (much <= 0 || come < 0.05 || age > 0.5) { return out; }
    for (const p of age < 0 && !caught.apart ? this.leads(web, caught, t, [come, much]) : []) { out.push(p); }
    for (const [i, part] of (caught.tied ? this.tied : this.few).entries()) {
      const tilt = (F.part(`${key}/${own}/${i}`) - 0.5) * 0.35 * tall, wide = round * (i === 1 || i === 2 ? 1.2 : 1);
      const line = [0, 0.25, 0.5, 0.75, 1].map((u): Held => ({ at: [x + Math.cos(Math.PI * u * come) * wide, y],
        up: tall * part + tilt * (u - 0.5) - Math.sin(Math.PI * u) * wide * 0.3 + pulls }));
      // No end of a winding is seen, and so none is splayed.
      const thick = (0.05 + 0.05 * tall) * (caught.tied ? 1.1 : 1);
      out.push({ ...this.bound(line, thick, [99, much, b + i]), row: y + 0.06, form: [9, 9 + wide * 3, much, b + i],
        turned: [age, age, -1, 99] });
    }
    return out;
  }
  // How high about somebody each winding is, as a part of how tall they are.
  private static readonly few: readonly number[] = [0.18, 0.38, 0.58, 0.8];
  private static readonly tied: readonly number[] = [0.1, 0.44, 0.58];
  private static leads({ knots }: Webbed, caught: Caught, t: number, [come, much]: Point): Piece[] {
    const { at: [x, y], tall, since } = caught, high = tall * 0.55, snapt = since - this.snaps(caught);
    const pull = this.pull(caught, t);
    return WebHung.near({ at: [x, y], up: high }, knots).slice(0, 2).flatMap(({ at, up }, i): Piece[] => {
      const loose = i ? Math.max(0, snapt) : 0, seen = much * (1 - F.soft((loose - 0.5) / 0.4));
      if (seen <= 0) { return []; }
      const line = [0, 0.33, 0.67, 1].map((u): Held => {
        // Snapped, it whips back toward its knot, and falls.
        const on = loose ? 1 - (1 - u) * (0.4 + 0.6 * Math.exp(-loose * 9)) : u * come * (1 - pull);
        const whips = loose ? (1 - u) * 0.35 * Math.sin(loose * 24) * Math.exp(-loose * 5) : 0;
        return { at: [x + (at[0] - x) * on + whips, y + (at[1] - y) * on],
          up: Math.max(0.03, high + (up - high) * on - (1 - u) * 5 * loose ** 2) };
      });
      const long = Math.hypot(at[0] - x, at[1] - y, up - high);
      return [{ ...this.bound(line, 0.1, [long, seen, i + 1]), row: Math.min(y, line[3]!.at[1]) - 0.05 }];
    });
  }
  private static bound(line: readonly Held[], wide: number,
    [long, much, own]: readonly [number, number, number]): Piece {
    return { of: 'webSilk', at: line[0]!.at, box: [0, 0, 0, 0], line, wides: [wide, wide], form: [0, long, much, own],
      turned: [-9, -9, 0, long] };
  }
  // The fire's own, which runs out with it.
  private static lights({ key, at, far, gone = 0, fire }: Webbed): Effect[] {
    const on = fire ? F.soft(gone / 0.15) * (1 - F.soft((gone - 0.7) / 0.9)) : 0;
    if (!fire || on < 0.01) { return []; }
    return [F.light(key, [(at[0] + fire[0]) / 2, (at[1] + fire[1]) / 2], far * 1.1, 1.1 * on)];
  }
  // For whoever asks for less motion: hung, and still; it comes and pales.
  static still({ key, at, far, knots, ropes, films, caught, gone }: Webbed, t: number): Shown {
    const on = F.soft(t / 0.3) * (gone === undefined ? 1 : 1 - F.soft(gone / 0.5));
    const shown = this.at({ key, at, far, knots, ropes, films, caught: caught.map(c => ({ ...c, since: 1 })) }, 9);
    const less = this.less.bind(this, on);
    return { ...shown, under: shown.under.map(less), among: shown.among.map(less) };
  }
  private static less(on: number, { form: [a, b, much, c], ...p }: Piece): Piece {
    return { ...p, form: [a, b, much * on, c] };
  }
}

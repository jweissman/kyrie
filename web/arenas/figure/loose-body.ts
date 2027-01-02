import { Rig, type Moved } from '../beasts/rig';
import type { Chain, Jointed, Thrown } from './jointed';
import { LoosePoints, type Point3, type Tie, type Ties } from './loose-points';
import { Space, type V } from './space';
import { Swing, type Length } from './swing';

// Three ways at right angles.
type Ways = readonly [V, V, V];
// A chain that hangs on a part of the trunk: its points, the first of them that one of the trunk's or none.
interface Hung { chain: Chain; on: 'behind' | 'before'; points: readonly number[]; lengths: readonly Length[] }
// What moves of a body: these two parts of its trunk, by their numbers, and after them each length that hangs on them.
const parts = { behind: 0, before: 1 } as const;

// A body that a blow has thrown (DR-729, OR-14347): from the very pose in which it was struck its trunk goes with the
// blow, its limbs, its head and its tail trail after, and it comes down, slides and lies as it fell. Where it goes is
// the rules' to say (Thrown); this is how it gets there.
export class LooseBody {
  private readonly points: LoosePoints;
  private readonly hung: readonly Hung[];
  private readonly first: Record<'behind' | 'before', { ways: Ways; mid: V }>;
  // How its middle stood from where it was when it was struck.
  private readonly off: readonly [number, number];
  private since = 0;
  private spare = 0;
  private lain = 0;
  // Whether it lies still, and need not be reckoned any more.
  rests = false;
  // start: the pose it was struck in, of somebody who faces so; size: how much larger than it was made.
  constructor(private readonly joints: Jointed, start: Float32Array,
    { thrown, facing, size }: { thrown: Thrown; facing: number; size: number }) {
    const turn = Float64Array.from(Rig.turned([0, 0, 0], { aside: facing }, [0, 0, (thrown.from ?? 0) * 100 / size]));
    const { limbs, trunk, head, tail } = joints;
    this.struck = new Float64Array(start.length);
    for (let n = 0; n < start.length; n += 12) { Swing.then({ of: turn, a: 0 }, { by: start, b: n }, this.struck, n); }
    this.goes = new Uint8Array(start.length / 12).fill(parts.before);
    this.goes[trunk.behind] = parts.behind;
    const points: Point3[] = limbs.map(({ places: [top] }, i) =>
      ({ at: this.stood(i < 2 ? trunk.behind : trunk.before, top!), round: trunk.round, light: 0.3 }));
    this.hung = [...limbs.map((chain, i): Hung => ({ chain, on: i < 2 ? 'behind' : 'before',
      points: [i, ...this.adds(points, chain)], lengths: this.lengths(chain, i < 2 ? 'behind' : 'before') })),
      { chain: head, on: 'before', points: [-1, ...this.adds(points, head, true)], lengths: [this.whole(head)] },
      ...tail ? [{ chain: tail, on: 'behind', points: [-1, ...this.adds(points, tail)],
        lengths: this.lengths(tail, 'behind') } satisfies Hung] : []];
    for (const [bone, on] of joints.with ?? []) { this.goes[bone] = this.goes[on]!; }
    this.all = new Float64Array(this.many * 12);
    const mid = LooseBody.middle(points.slice(0, 4).map(p => p.at));
    this.points = new LoosePoints(points, this.held(points), LooseBody.paces(points, mid, thrown, size));
    this.off = [mid[0], mid[1]];
    this.first = { behind: this.part('behind'), before: this.part('before') };
    this.pull = LooseBody.pull(thrown) * 100 / size;
  }
  // How each bone stood, turned the way that they faced.
  private readonly struck: Float64Array;
  // With which of them each bone goes; how many there are; and how each has moved just now.
  private readonly goes: Uint8Array;
  private many = 2;
  private readonly all: Float64Array;
  private readonly pull: number;
  private static readonly pairs = [[0, 1], [2, 3], [0, 2], [1, 3], [0, 3], [1, 2]] as const;
  private static middle(all: readonly V[]): V {
    return [0, 1, 2].map(k => all.reduce((sum, p) => sum + p[k]!, 0) / all.length) as unknown as V;
  }
  private static tied([a, b]: readonly [number, number], far: V, firm = 1): Tie {
    const long = Math.hypot(...far);
    return { a, b, least: long, most: long, firm };
  }
  // whole: as one length, from its beginning to its end.
  private adds(points: Point3[], { places, bones, round }: Chain, whole = false): number[] {
    const ends = whole ? [[places.at(-1)!, bones.at(-1)!] as const]
      : places.slice(1).map((at, i) => [at, bones[i]!] as const);
    return ends.map(([at, bone]) =>
      points.push({ at: this.stood(bone, at), round, light: 1 }) - 1);
  }
  // Each goes on from the one before it.
  private lengths({ places, bones }: Chain, on: Hung['on']): Length[] {
    return bones.map((bone, i) => this.length([bone], i ? this.many - 1 : parts[on], [places[i]!, places[i + 1]!]));
  }
  private whole({ places, bones }: Chain): Length {
    return this.length(bones, parts.before, [places[0]!, places.at(-1)!]);
  }
  private length(bones: readonly number[], on: number, [from, to]: readonly [V, V]): Length {
    const at = this.many++;
    for (const bone of bones) { this.goes[bone] = at; }
    return { at, on, from: this.stood(bones[0]!, from), to: this.stood(bones.at(-1)!, to) };
  }
  // Where a place of a bone was as they were struck.
  private stood(bone: number, at: V): V {
    const { spare: to } = Swing;
    Swing.put(this.struck, bone, at, to);
    return [to[0]!, to[1]!, to[2]!];
  }
  // The ties are the same of all who are put together alike, and worked out once.
  private static readonly holds = new WeakMap<Jointed, Ties>();
  private held(points: readonly Point3[]): Ties {
    const { joints, hung } = this, known = LooseBody.holds.get(joints);
    if (known) { return known; }
    const ties: Tie[] = [], rest = joints.limbs.map(l => l.places[0]!);
    for (const [a, b] of LooseBody.pairs) { ties.push(LooseBody.tied([a, b], Space.from(rest[a]!, rest[b]!))); }
    for (const one of hung) { LooseBody.ties(ties, one, rest); }
    const made = LoosePoints.ties(ties, points);
    LooseBody.holds.set(joints, made);
    return made;
  }
  // Each length keeps its own; no limb is folded flat; and what hangs on no point of the trunk is tied to three of
  // them.
  private static ties(out: Tie[], { chain: { places }, points, on }: Hung, rest: readonly V[]): void {
    if (points[0] === -1) {
      const [a, b, c] = on === 'before' ? [2, 3, 0] : [0, 1, 2],
        end = points.length === 2 ? places.at(-1)! : places[1]!;
      for (const n of [a!, b!]) { out.push(this.tied([n, points[1]!], Space.from(rest[n]!, end))); }
      const far = Math.hypot(...Space.from(rest[c!]!, end));
      out.push({ a: c!, b: points[1]!, least: far * 0.8, most: far * 1.15, firm: 0.5 });
    }
    for (let i = points[0] === -1 ? 2 : 1; i < points.length; i++) {
      out.push(this.tied([points[i - 1]!, points[i]!], Space.from(places[i - 1]!, places[i]!)));
    }
    if (points[0] === -1) { return; }
    const long = places.reduce((sum, p, i) => i ? sum + Math.hypot(...Space.from(places[i - 1]!, p)) : 0, 0);
    out.push({ a: points[0]!, b: points.at(-1)!, least: long * 0.45, most: long, firm: 0.6 });
  }
  // How fast it falls that comes up so high and down again in so long, in squares to a second in a second.
  private static pull({ high, lasts, held }: Thrown): number { return held ? 14 : 8 * high / (lasts / 1000) ** 2; }
  // How many parts of a turn one goes over that is thrown, by how far; and how much of the blow its limbs have at once.
  private static readonly over = { least: 0.3, each: 0.11, most: 1.25, chance: 0.35 } as const;
  private static readonly limp = 0.45;
  // Each a little otherwise, by its number alone.
  private static chance(id: number, n: number): number {
    const at = Math.sin(id * 12.9898 + n * 78.233) * 43758.5453;
    return (at - Math.floor(at)) * 2 - 1;
  }
  // The trunk with the blow and over by it, its upper part the faster, and somewhat about; the limbs less.
  private static paces(points: readonly Point3[], mid: V, { id, way: [x, y], far, lasts, high, from = 0 }: Thrown,
    size: number): V[] {
    const { least, each, most, chance } = this.over, s = lasts / 1000, unit = 100 / size;
    const turns = Math.min(most, least + each * far) * (1 + chance * this.chance(id, 1)) * 2 * Math.PI / s;
    const spin: V = [-y * turns, x * turns, this.chance(id, 2) * Math.min(1, far / 3) * 5];
    return points.map(({ at, light }) => {
      const turned = Space.cross(spin, Space.from(mid, at)), part = light === 1 ? this.limp : 1;
      const pace = far * 0.8 / s * unit;
      return [x * pace * part + turned[0] * part, y * pace * part + turned[1] * part,
        (4 * high - from) / s * unit + turned[2] * part];
    });
  }
  // Whether this throw is another than the one it was made for.
  past({ since }: Thrown): boolean { return since < this.since; }
  // On to where the rules have it now. to: the pose that it gets up into, if it does, and which way it faces then.
  on(thrown: Thrown, size: number, to?: { rows: Float32Array; facing: number }): void {
    const ms = Math.max(0, Math.min(60, thrown.since - this.since)), { points, off } = this, unit = 100 / size;
    this.since = thrown.since;
    if (this.rests && !to) { return; }
    this.spare += ms / 1000;
    // Its middle comes to be over where it is.
    const left = Math.max(0, 1 - thrown.since / thrown.lasts);
    const want = [0, 1].map(k => off[k]! * left + thrown.on[k]! * unit) as [number, number];
    const goal = to && this.places(to, want), risen = Math.min(1, (thrown.rises ?? 0) / LooseBody.rises);
    for (; this.spare >= LoosePoints.step; this.spare -= LoosePoints.step) {
      points.falls(goal ? 0 : this.pull);
      this.brought(want, thrown.held ? thrown.up * unit : undefined);
      if (goal) { points.drawn(goal, 0.06 + 0.5 * risen ** 2); }
      points.holds();
    }
    this.lain = points.moved < 0.12 && thrown.since > thrown.lasts ? this.lain + ms : 0;
    this.rests = !goal && (this.lain > 120 || thrown.since > thrown.lasts + 1800);
  }
  // The middle of its trunk, to a place; and to so high, where it is held there.
  private brought([x, y]: readonly [number, number], up?: number): void {
    const { points, points: { now } } = this;
    points.shift(0, 4, [x - (now[0]! + now[3]! + now[6]! + now[9]!) / 4,
      y - (now[1]! + now[4]! + now[7]! + now[10]!) / 4,
      up === undefined ? 0 : up - (now[2]! + now[5]! + now[8]! + now[11]!) / 4]);
  }
  // How long it takes to get up, in milliseconds.
  static readonly rises = 300;
  private places({ rows, facing }: { rows: Float32Array; facing: number }, [x, y]: readonly [number, number]): V[] {
    const { joints: { trunk, limbs }, hung } = this, turn = Rig.turned([0, 0, 0], { aside: facing }, [x, y, 0]);
    const put = LooseBody.placed.bind(LooseBody, rows, turn);
    const out: V[] = limbs.map(({ places: [top] }, i) => put(i < 2 ? trunk.behind : trunk.before, top!));
    for (const { chain: { places, bones }, points } of hung) {
      for (const [i, n] of points.slice(1).entries()) {
        out[n] = points.length === 2 ? put(bones.at(-1)!, places.at(-1)!) : put(bones[i]!, places[i + 1]!);
      }
    }
    return out;
  }
  private static placed(rows: Float32Array, turn: Moved, bone: number, at: V): V {
    return Rig.put(turn, Rig.put([...rows.subarray(bone * 12, bone * 12 + 12)], at));
  }
  // How the trunk stands: behind and before it has the same length, and each its own side.
  private part(which: 'behind' | 'before'): { ways: Ways; mid: V } {
    const { points } = this, [a, b, c, d] = [0, 1, 2, 3].map(n => points.at(n)) as [V, V, V, V];
    const [back, fore] = [Space.between(a, b, 0.5), Space.between(c, d, 0.5)], long = Space.unit(Space.from(back,
      fore));
    const side = Space.square(which === 'behind' ? Space.from(a, b) : Space.from(c, d), long);
    return { ways: [long, side, Space.cross(long, side)], mid: which === 'behind' ? back : fore };
  }
  // The bones of it, for somebody who faces so and stands where the rules have them, so high.
  rows(out: Float32Array, { on: [x, y], up }: Thrown, { facing, size }: { facing: number; size: number }): void {
    const { hung, goes, all, many, struck } = this, unit = 100 / size, c = Math.cos(facing), s = Math.sin(facing);
    const { home, homes } = LooseBody, east = -x * unit, south = -y * unit;
    // Turned back to the east, and brought home.
    home[0] = c; home[1] = s; home[3] = c * east + s * south;
    home[4] = -s; home[5] = c; home[7] = c * south - s * east;
    home[11] = -up * unit;
    this.turned('behind');
    this.turned('before');
    for (const one of hung) { this.hangs(one); }
    for (let n = 0; n < many; n++) { Swing.then({ of: home, a: 0 }, { by: all, b: n * 12 }, homes, n * 12); }
    for (let n = 0; n < goes.length; n++) {
      Swing.then({ of: homes, a: goes[n]! * 12 }, { by: struck, b: n * 12 }, out, n * 12);
    }
  }
  private static readonly home = Float64Array.of(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0);
  // Room for as many as any body has.
  private static readonly homes = new Float64Array(64 * 12);
  // How a part of the trunk has moved since it was struck.
  private turned(which: 'behind' | 'before'): void {
    const { ways: [f, r, u], mid: from } = this.first[which], { ways: [nf, nr, nu], mid: to } = this.part(which);
    const { all } = this;
    for (let i = 0, n = parts[which] * 12; i < 3; i++, n += 4) {
      for (let k = 0; k < 3; k++) { all[n + k] = nf[i]! * f[k]! + nr[i]! * r[k]! + nu[i]! * u[k]!; }
      all[n + 3] = to[i]! - all[n]! * from[0] - all[n + 1]! * from[1] - all[n + 2]! * from[2];
    }
  }
  private static readonly ends = new Float64Array(6);
  // Each bone with the one before it, and then swung to where its end is.
  private hangs({ points: ends, lengths }: Hung): void {
    const { all, points: { now } } = this, { ends: to } = LooseBody, [first] = ends;
    if (first === -1) { Swing.put(all, lengths[0]!.on, lengths[0]!.from, to); } else {
      for (let k = 0; k < 3; k++) { to[k] = now[first! * 3 + k]!; }
    }
    for (let i = 0; i < lengths.length; i++) {
      for (let k = 0; k < 3; k++) { to[3 + k] = now[ends[i + 1]! * 3 + k]!; }
      Swing.to(all, lengths[i]!, to);
      for (let k = 0; k < 3; k++) { to[k] = to[3 + k]!; }
    }
  }
}

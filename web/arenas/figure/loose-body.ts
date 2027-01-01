import { Rig, type Moved } from '../beasts/rig';
import type { Chain, Jointed, Thrown } from './jointed';
import { LoosePoints, type Point3, type Tie } from './loose-points';
import { Space, type V } from './space';
import { Swing } from './swing';

// Three ways at right angles.
type Ways = readonly [V, V, V];
// A chain that hangs on a part of the trunk: its points, the first of them that one of the trunk's or none.
interface Hung { chain: Chain; on: 'behind' | 'before'; points: readonly number[]; lengths: readonly Length[] }
// A length of one, from where to where it was as it was struck, and the bones that go with it.
interface Length { bones: readonly number[]; from: V; to: V }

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
  constructor(private readonly joints: Jointed, private readonly start: Float32Array,
    { thrown, facing, size }: { thrown: Thrown; facing: number; size: number }) {
    const turn = Rig.turned([0, 0, 0], { aside: facing }, [0, 0, (thrown.from ?? 0) * 100 / size]),
      { limbs, trunk, head, tail } = joints;
    this.was = Array.from({ length: start.length / 12 }, (_, n) =>
      Rig.then(turn, [...start.subarray(n * 12, n * 12 + 12)]));
    const points: Point3[] = limbs.map(({ places: [top] }, i) =>
      ({ at: Rig.put(this.was[i < 2 ? trunk.behind : trunk.before]!, top!), round: trunk.round, light: 0.3 }));
    const ties: Tie[] = [], rest = limbs.map(l => l.places[0]!);
    for (const [a, b] of LooseBody.pairs) { ties.push(LooseBody.tied([a, b], Space.from(rest[a]!, rest[b]!))); }
    this.hung = [...limbs.map((chain, i): Hung => ({ chain, on: i < 2 ? 'behind' : 'before',
      points: [i, ...this.adds(points, chain)], lengths: this.lengths(chain) })),
      { chain: head, on: 'before', points: [-1, ...this.adds(points, head, true)], lengths: [this.whole(head)] },
      ...tail ? [{ chain: tail, on: 'behind', points: [-1, ...this.adds(points, tail)],
        lengths: this.lengths(tail) } satisfies Hung] : []];
    for (const one of this.hung) { LooseBody.ties(ties, one, rest); }
    const mid = LooseBody.middle(points.slice(0, 4).map(p => p.at));
    this.points = new LoosePoints(points, ties, LooseBody.paces(points, mid, thrown, size));
    this.off = [mid[0], mid[1]];
    this.first = { behind: this.part('behind'), before: this.part('before') };
    this.pull = LooseBody.pull(thrown) * 100 / size;
  }
  private readonly was: readonly Moved[];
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
      points.push({ at: Rig.put(this.was[bone]!, at), round, light: 1 }) - 1);
  }
  private lengths({ places, bones }: Chain): Length[] {
    return bones.map((bone, i) => ({ bones: [bone], from: Rig.put(this.was[bone]!, places[i]!),
      to: Rig.put(this.was[bone]!, places[i + 1]!) }));
  }
  private whole({ places, bones }: Chain): Length {
    return { bones, from: Rig.put(this.was[bones[0]!]!, places[0]!),
      to: Rig.put(this.was[bones.at(-1)!]!, places.at(-1)!) };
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
      points.steps(goal ? 0 : this.pull, () => {
        const mid = LooseBody.middle([0, 1, 2, 3].map(n => points.at(n)));
        points.shift(0, 4, [want[0] - mid[0], want[1] - mid[1], thrown.held ? thrown.up * unit - mid[2] : 0]);
        if (goal) { points.drawn(goal, 0.06 + 0.5 * risen ** 2); }
      });
    }
    this.lain = points.moved < 0.12 && thrown.since > thrown.lasts ? this.lain + ms : 0;
    this.rests = !goal && (this.lain > 120 || thrown.since > thrown.lasts + 1800);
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
    const { joints, joints: { trunk }, hung, was } = this, unit = 100 / size, all: Moved[] = [];
    const home = Rig.then(Rig.turned([0, 0, 0], { aside: -facing }), Rig.turned([0, 0, 0], {}, [-x * unit, -y * unit,
      -up * unit]));
    const homes = new Map<Moved, Moved>(), parts = { behind: this.turned('behind'), before: this.turned('before') };
    all[trunk.behind] = parts.behind;
    all[trunk.before] = parts.before;
    for (const one of hung) { this.hangs(all, one, parts[one.on]); }
    for (const [bone, on] of joints.with ?? []) { all[bone] = all[on]!; }
    for (const [n, m] of was.entries()) {
      const moved = all[n] ?? parts.before, now = homes.get(moved) ?? Rig.then(home, moved);
      homes.set(moved, now);
      LooseBody.put(out, n * 12, now, m);
    }
  }
  // The same as Rig.then, straight into a row: forty of them are written in every frame.
  private static put(out: Float32Array, at: number, a: Moved, b: Moved): void {
    for (let row = 0; row < 12; row += 4) {
      const x = a[row]!, y = a[row + 1]!, z = a[row + 2]!;
      for (let k = 0; k < 4; k++) { out[at + row + k] = x * b[k]! + y * b[k + 4]! + z * b[k + 8]!; }
      out[at + row + 3]! += a[row + 3]!;
    }
  }
  // How a part of the trunk has moved since it was struck.
  private turned(which: 'behind' | 'before'): Moved {
    const { ways: was, mid: from } = this.first[which], { ways: now, mid: to } = this.part(which);
    return LooseBody.moved([0, 1, 2].map(i => [0, 1, 2].map(k =>
      now[0][i]! * was[0][k]! + now[1][i]! * was[1][k]! + now[2][i]! * was[2][k]!) as unknown as V) as unknown as Ways,
    from, to);
  }
  private static moved(rows: Ways, from: V, to: V): Moved {
    return rows.flatMap((row, i) => [...row, to[i]! - Space.dot(row, from)]);
  }
  // Each bone with the one before it, and then swung to where its end is.
  private hangs(all: Moved[], { points, lengths }: Hung, on: Moved): void {
    let last = on, from = points[0] === -1 ? Rig.put(on, lengths[0]!.from) : this.points.at(points[0]!);
    for (const [i, { bones, from: a, to: b }] of lengths.entries()) {
      const to = this.points.at(points[i + 1]!);
      last = Swing.to(last, [a, b], [from, to]);
      for (const bone of bones) { all[bone] = last; }
      from = to;
    }
  }
}

import { SolidBlocks } from './solid-blocks';
import { SolidChance } from './solid-chance';
import { type Block, type Body, type Finish, type Hung, type Line, type Piece, type Sides, type Steps, stuffs,
  type Tube, type Turned, type U, type V } from './solid-types';
import { BallBody } from './ball-body';
import { SquaredBody } from './solid-body';
import { SolidTube } from './solid-tube';
import { Ways } from './solid-ways';
import { TurnedBody } from './turned-body';

// One face of a piece as it is made: the corners of its net, by their numbers, and how many there are to a row.
interface Net { ids: readonly number[]; wide: number; out: V }

// The solids of a place, put together piece by piece: stones, boards, beams and jars, each with its edges worn and its
// faces a little out of true, and each whole, its underside too. The card has their corners and faces from here; the
// light about corners is worked out from their bodies (SoftLight).
export class Solids {
  // How many numbers there are to a corner: its place, the way it faces, where in its piece it is, the longest way of
  // that first; then the stuff, a number of the piece's own, how near an edge it is, and how dark.
  static readonly wide = 13;
  readonly chance = new SolidChance(77);
  readonly bodies: Body[] = [];
  // The stairs that were laid among them (SolidStair).
  readonly stairs: Steps[] = [];
  private readonly corners: number[] = [];
  private readonly nets: { net: Net; cast: boolean }[] = [];
  get floats(): Float32Array { return new Float32Array(this.corners); }
  // All faces but those that lie against something, where nobody can see them: first those that throw a shadow, block
  // by block, and then the rest so.
  get faces(): { order: Uint32Array; casting: number; blocks: readonly Block[] } {
    const [cast, late] = [[] as number[], [] as number[]];
    const near = this.near();
    for (const { net, cast: casts } of this.nets) {
      if (this.hidden(net, near)) { continue; }
      const { ids, wide } = net, to = casts ? cast : late;
      for (let i = 0; i + wide < ids.length; i++) {
        if (i % wide === wide - 1) { continue; }
        const [a, b, c, d] = [ids[i]!, ids[i + wide]!, ids[i + wide + 1]!, ids[i + 1]!];
        to.push(a, b, c, a, c, d);
      }
    }
    const { corners } = this, { wide } = Solids, [first, then] = [SolidBlocks.sorted(cast, corners, wide),
      SolidBlocks.sorted(late, corners, wide, cast.length)];
    return { order: new Uint32Array(first.order.concat(then.order)), casting: cast.length,
      blocks: first.blocks.concat(then.blocks) };
  }
  // Which bodies there are over each square of the ground.
  private near(): ReadonlyMap<number, readonly Body[]> {
    const near = new Map<number, Body[]>();
    for (const body of this.bodies) {
      const { lo, hi } = body;
      for (let x = Math.floor(lo[0]); x <= hi[0]; x++) {
        for (let y = Math.floor(lo[1]); y <= hi[1]; y++) {
          const cell = Solids.cell(x, y), had = near.get(cell);
          if (had) { had.push(body); } else { near.set(cell, [body]); }
        }
      }
    }
    return near;
  }
  private static cell(x: number, y: number): number { return Math.floor(x) * 1000 + Math.floor(y); }
  // Whether every part of a face has something else close before it.
  private hidden({ ids, wide, out }: Net, near: ReadonlyMap<number, readonly Body[]>): boolean {
    if (!out[0] && !out[1] && !out[2]) { return false; }
    const rows = ids.length / wide, parts = [0, 0.5, 1];
    return parts.every(a => parts.every(b => {
      // The middle of a face may lie between two of its corners.
      const [i, k] = [a * (rows - 1), b * (wide - 1)];
      const [p, q] = [ids[Math.floor(i) * wide + Math.floor(k)]!, ids[Math.ceil(i) * wide + Math.ceil(k)]!];
      const [x, y, z] = [0, 1, 2].map(n => (this.corners[p * Solids.wide + n]! + this.corners[q * Solids.wide + n]!) / 2
        + out[n]! * 0.06) as unknown as V;
      return near.get(Solids.cell(x, y))?.some(n => x > n.lo[0] && x < n.hi[0] && y > n.lo[1] && y < n.hi[1]
        && z > n.lo[2] && z < n.hi[2] && n.has(x, y, z)) ?? false;
    }));
  }
  private corner(all: readonly V[], told: readonly number[]): number {
    const at = this.corners.length / Solids.wide;
    for (const v of all) { this.corners.push(v[0], v[1], v[2]); }
    for (const n of told) { this.corners.push(n); }
    return at;
  }
  // Where a face is parted along one way: at the start and the end of each rounded edge, and between them.
  private static parts(half: number, round: number, fine: number): number[] {
    if (!round) { return [-half, half]; }
    const many = Math.max(1, Math.round((half - round) * 2 / fine));
    return [-half, ...Array.from({ length: many + 1 }, (_, i) => (half - round) * (2 * i / many - 1)), half];
  }
  // Of what is seen from one end of a way alone, the worn edge at its other end is not made either.
  private static seen(parts: number[], way: number, shown?: Sides): number[] {
    const [low, high] = [-1, 1].map(end => !shown || shown.some(([w, e]) => w === way && e === end));
    return low === high || parts.length < 4 ? parts : low ? parts.slice(0, -1) : parts.slice(1);
  }
  piece(piece: Piece): void {
    const { at, half, round = 0.03, ways = Ways.plain, stuff, shade = 1, cast = true, fine = 0.5, whole,
      shown, turns } = piece;
    const own = this.chance.next(), r = round < 0.012 ? 0 : half.reduce((n, h) => Math.min(n, h * 0.9), round);
    const parts = half.map((h, way) => Solids.seen(Solids.parts(h, r, fine), way, shown));
    const told = [stuffs.indexOf(stuff), own + (whole ? 1 : 0) + (turns ? 8 : 0), 0, shade];
    for (const axis of [0, 1, 2]) {
      const [b, c] = [(axis + 1) % 3, (axis + 2) % 3];
      for (const side of [-1, 1]) {
        if (shown && !shown.some(([way, end]) => way === axis && end === side)) { continue; }
        const ids = parts[b]!.flatMap(s => parts[c]!.map(t => {
          const p: [number, number, number] = [0, 0, 0];
          [p[axis], p[b], p[c]] = [side * half[axis]!, s, t];
          return this.worn(piece, { p, r, axis, side }, told);
        }));
        const out = [0, 1, 2].map(i => i === axis ? side : 0) as unknown as V;
        this.nets.push({ cast, net: { ids, wide: parts[c]!.length, out: Ways.unit(Ways.along(ways, out)) } });
      }
    }
    if (cast) { this.bodies.push(new SquaredBody(at, half, ways)); }
  }
  // A corner of a piece, with its edge worn round, and not quite where it would be.
  private worn({ at, half, rough = 0.012, ways = Ways.plain, taper = 0, fades = 0 }: Piece,
    { p, r, axis, side }: { p: V; r: number; axis: number; side: number },
    [stuff, own, , shade]: readonly number[]): number {
    const inner = p.map((v, i) => Math.max(r - half[i]!, Math.min(half[i]! - r, v))) as unknown as V;
    const out = r ? Ways.unit(Ways.less(p, inner)) : [0, 1, 2].map(i => i === axis ? side : 0) as unknown as V;
    const edge = 1 - Math.max(Math.abs(out[0]), Math.abs(out[1]), Math.abs(out[2])), seed = own! % 1 * 97;
    const bump = !r ? 0 : rough * (SolidChance.noise(p[0] * 2.1 + seed, p[1] * 2.1, p[2] * 2.1 + seed)
      + (edge > 0.1 ? 1.1 * SolidChance.noise(p[0] * 5 + seed, p[1] * 5, p[2] * 5) - 0.5 : 0));
    const q = Ways.and(inner, [out[0] * (r + bump), out[1] * (r + bump), out[2] * (r + bump)]);
    const narrow = 1 - taper * (q[2] / half[2] / 2 + 0.5);
    const long = half[0] >= half[1] && half[0] >= half[2] ? 0 : half[1] >= half[2] ? 1 : 2;
    return this.corner([Ways.and(at, Ways.along(ways, [q[0] * narrow, q[1], q[2]])), Ways.along(ways, out),
      [q[long]!, q[(long + 1) % 3]!, q[(long + 2) % 3]!]], [stuff!, own!, edge * 2.4,
      shade! * (1 - fades * (0.5 - p[0] / half[0] / 2))]);
  }
  // A beam from place to place, so broad and so deep.
  beam(from: V, to: V, [broad, deep]: U, look: Finish): void {
    const whole = Ways.less(to, from), way = Ways.unit(whole);
    const aside: V = Math.abs(way[2]) > 0.98 ? [1, 0, 0] : Ways.unit(Ways.cross([0, 0, 1], way));
    this.piece({ at: [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2],
      half: [Math.hypot(whole[0], whole[1], whole[2]) / 2, broad / 2, deep / 2],
      ways: [way, aside, Ways.cross(way, aside)], round: 0.018, rough: 0.008, fine: 0.9, ...look });
  }
  turned([x, y, z]: V, line: Line, stuff: Finish['stuff'], { sides = 18, shade = 1, lean: [a, b] = [0, 0],
    cast = true, aloft }: Turned = {}): void {
    const own = this.chance.next(), seed = own * 50, told = [stuffs.indexOf(stuff), own + 2 * (aloft ?? 0), 0, shade];
    const ids = line.flatMap(([r, up], i) => {
      const was = line[Math.max(0, i - 1)]!, next = line[Math.min(line.length - 1, i + 1)]!;
      const [out, rise] = [next[0] - was[0], next[1] - was[1]];
      return Array.from({ length: sides + 1 }, (_, k) => {
        const turn = k / sides * 2 * Math.PI, [c, s] = [Math.cos(turn), Math.sin(turn)];
        const far = r * (1 + 0.022 * SolidChance.noise(c * 1.3 + seed, s * 1.3, up * 2));
        return this.corner([[x + c * far + a * up, y + s * far + b * up, z + up],
          Ways.unit([c * rise, s * rise, -out]), [turn / 2, up, r]], told);
      });
    });
    this.nets.push({ cast, net: { ids, wide: sides + 1, out: [0, 0, 0] } });
    if (cast) { this.bodies.push(new TurnedBody([x, y, z], line)); }
  }
  // What hangs, as so many places across and down.
  hung({ many: [wide, tall], at, out = [0, 1, 0], about, worn, stuff, shade = 1, whole, cast = !!about,
    aloft }: Hung): void {
    const own = this.chance.next() + (whole ? 1 : 0) + 2 * (aloft ?? 0), ids: number[] = [];
    for (let i = 0; i <= tall; i++) {
      for (let k = 0; k <= wide; k++) {
        const [a, b] = [k / wide, i / tall], here = at(a, b);
        const [x, y] = [Ways.less(at(a + 0.02, b), at(a - 0.02, b)), Ways.less(at(a, b + 0.02), at(a, b - 0.02))];
        const n = Ways.unit(Ways.cross(x, y)), from = about ? Ways.less(here, about(b)) : out;
        const way = Ways.dot(n, from) < 0 ? [-n[0], -n[1], -n[2]] as const : n;
        ids.push(this.corner([here, way, [a, b, 0]],
          [stuffs.indexOf(stuff), own, worn?.(here[0], here[1]) ?? 0, shade]));
      }
    }
    this.nets.push({ cast, net: { ids, wide: wide + 1, out: [0, 0, 0] } });
  }
  // What is long and round. It is known by balls along it, for the light about it.
  tube(tube: Tube): void {
    const made = new SolidTube(tube, this.chance.next() * 50);
    this.hung(made.hung);
    for (const { at, wide } of made.balls) { this.bodies.push(new BallBody(at, wide)); }
  }
}

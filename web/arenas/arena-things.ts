import type { Point, Pointed } from 'kyr-cartographer';
import type { Loose, LooseKind, Piece, Strip } from './arena-types';

// What the rules say of a thing by its size and by what it is made of: how hard it is, which is taken from every harm
// done to it; its hit points; and its armour class, five and a little more for one that is small (the rules' tables of
// breaking things). thick: how thick its walls are, in inches, each worth so many hit points.
const stuffs: Readonly<Record<string, { hard: number; each: number; thick: number }>> = {
  wax: { hard: 0, each: 1, thick: 1 },
  wood: { hard: 5, each: 10, thick: 0.5 }, clay: { hard: 1, each: 1, thick: 1 },
  iron: { hard: 10, each: 30, thick: 0.25 },
  stone: { hard: 8, each: 15, thick: 3 }, cloth: { hard: 0, each: 2, thick: 1 } };

// Something loose on the floor as it is now. rounds: the circles its foot is made of, from its middle, as it is first
// pictured; round: how wide each is. turn: clockwise, in parts of a circle's own measure. going, spin: in a tick. up:
// how high off the floor it is. piece: which of its kind's broken pieces it is, for one that is no longer whole.
export interface Thing { name: string; kind: string; piece?: number; spilled?: boolean;
  fixed?: true; at: [number, number]; was: [number, number];
  turn: number; before: number; up: number; high: number; rises: number; going: [number, number]; spin: number;
  rounds: readonly Point[]; round: number; foot: Point; weight: number; hp: number; left: number; hard: number;
  ac: number; awake: boolean; moved: boolean }

// How a thing loose on a floor is made from its record, and broken, and where it stands.
export class ArenaThings {
  static of({ name, kind, at, turn, foot, high, of, weight, cluster }: Loose): Thing {
    const { hard, each, thick } = stuffs[of] ?? stuffs.wood!;
    const across = typeof foot === 'number' ? [foot * 2, foot * 2] as const : foot, now = turn * Math.PI / 8;
    const hp = Math.max(1, Math.round(each * thick)), size = Math.max(across[0], across[1]);
    const base = cluster ? { round: cluster.radius, rounds: cluster.feet, fixed: true as const } : this.rounds(across);
    return { ...this.made(name, kind, at), turn: now, before: now, high, ...base, foot: across,
      weight, hp, left: hp, hard, ac: size > 2 ? 5 : size > 0.5 ? 6 : 7 };
  }
  private static made(name: string, kind: string, [x, y]: Point): Pick<Thing, 'name' | 'kind' | 'at' | 'was' | 'up' | 'rises'
    | 'going' | 'spin' | 'awake' | 'moved'> {
    return { name, kind, at: [x, y], was: [x, y], up: 0, rises: 0, going: [0, 0], spin: 0, awake: false, moved: false };
  }
  // A foot as a row of circles along its longer side.
  private static rounds([wide, deep]: Point): { rounds: Point[]; round: number } {
    const round = Math.min(wide, deep) / 2, long = Math.max(wide, deep) / 2 - round;
    const many = Math.max(1, Math.ceil(long / round) + 1);
    return { round, rounds: many === 1 || long < 0.05 ? [[0, 0]] : Array.from({ length: many }, (_, i) => {
      const along = -long + 2 * long * i / (many - 1);
      return wide > deep ? [along, 0] as const : [0, along] as const;
    }) };
  }
  // The pieces a thing comes to, where it stood and going as it went.
  static pieces(of: Thing, pieces: readonly Piece[]): Thing[] {
    const c = Math.cos(of.turn), s = Math.sin(of.turn);
    return pieces.flatMap(({ lies, high, weight, from = [0, 0, 0], spill }, i): Thing[] => {
      if (spill ? of.spilled : of.left > 0) { return []; }
      const [x, y, z] = from, at: Point = [of.at[0] + x * c - y * s, of.at[1] + x * s + y * c];
      return [{ ...this.made(`${of.name}/${i}`, of.kind, at), piece: i, turn: of.turn, before: of.turn,
        up: of.up + z, high, rounds: [[0, 0]], round: Math.max(0.05, Math.min(lies[0], lies[1]) / 2),
        foot: lies, weight, hp: 0, left: 0, hard: 0, ac: 5, awake: true, going: [...of.going], moved: true }];
    });
  }
  // Where its circles are now.
  static feet({ at: [x, y], turn, rounds }: Thing): Point[] {
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    return rounds.map(([a, b]) => [x + a * c - b * s, y + a * s + b * c]);
  }
  static turned(turn: number, { turns }: Strip): number {
    const at = Math.round(turn / (2 * Math.PI) * turns) % turns;
    return at < 0 ? at + turns : at;
  }
  // The same pose as the picture, excluding its shadow. The foot stays on the ground in flight.
  static outline(t: Thing, first: Pointed, look?: Strip, shown: { at: Point; turn: number } = t): Pointed {
    const pose = look?.paths?.[this.turned(shown.turn, look)];
    if (!pose?.length && !t.moved) { return first; }
    const { turn, at: [x, y] } = shown, [w, h] = t.foot, c = Math.cos(turn), s = Math.sin(turn), line: Point[] = [];
    const bx = (Math.abs(w * c) + Math.abs(h * s)) / 2, by = (Math.abs(w * s) + Math.abs(h * c)) / 2;
    const at = [x - bx, y - by, bx * 2, by * 2] as const;
    if (look && pose?.length) {
      const { foot: [u, v], unit } = look;
      const paths = pose.map(path => path.map(([a, b]): Point => [x + (a - u) / unit, y - t.up + (b - v) / unit]));
      return { ...first, at, paths, outline: this.hull(paths.flat()) };
    }
    if (first.paths && t.fixed) {
      const [a, b, wide, deep] = first.at, dx = x - a - wide / 2, dy = y - b - deep / 2 - t.up;
      const paths = first.paths.map(path => path.map(([u, v]): Point => [u + dx, v + dy]));
      return { ...first, at, paths, outline: this.hull(paths.flat()) };
    }
    for (const [a, b] of [[-w, -h], [w, -h], [w, h], [-w, h]] as const) {
      const at: Point = [x + (a * c - b * s) / 2, y + (a * s + b * c) / 2 - t.up];
      line.push(at, [at[0], at[1] - t.high]);
    }
    return { ...first, at, outline: this.hull(line) };
  }
  // The line drawn tight about so many points.
  private static hull(points: readonly Point[]): Point[] {
    const all = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    return [...this.half(all), ...this.half(all.reverse())];
  }
  private static half(all: readonly Point[]): Point[] {
    const out: Point[] = [];
    for (const p of all) {
      while (out.length > 1 && this.cross(out.at(-2)!, out.at(-1)!, p) <= 0) { out.pop(); }
      out.push(p);
    }
    return out.slice(0, -1);
  }
  private static cross([ax, ay]: Point, [bx, by]: Point, [x, y]: Point): number {
    return (bx - ax) * (y - ay) - (by - ay) * (x - ax);
  }
  // Its picture: itself, or the piece it is.
  static look({ kind, piece, spilled }: Thing, kinds: Readonly<Record<string, LooseKind>>): Strip | undefined {
    const whole = kinds[kind];
    if (piece !== undefined) { return whole?.broken?.[piece]; }
    return spilled ? whole?.spilled ?? whole : whole;
  }
}

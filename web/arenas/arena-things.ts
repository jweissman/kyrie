import type { Point, Pointed } from 'kyr-cartographer';
import type { Loose, LooseKind, Piece } from './arena-types';

// What the rules say of a thing by its size and by what it is made of: how hard it is, which is taken from every harm
// done to it; its hit points; and its armour class, five and a little more for one that is small (the rules' tables of
// breaking things). thick: how thick its walls are, in inches, each worth so many hit points.
const stuffs: Readonly<Record<string, { hard: number; each: number; thick: number }>> = {
  wood: { hard: 5, each: 10, thick: 0.5 }, clay: { hard: 1, each: 1, thick: 1 },
  iron: { hard: 10, each: 30, thick: 0.25 },
  stone: { hard: 8, each: 15, thick: 3 }, cloth: { hard: 0, each: 2, thick: 1 } };

// Something loose on the floor as it is now. rounds: the circles its foot is made of, from its middle, as it is first
// pictured; round: how wide each is. turn: clockwise, in parts of a circle's own measure. going, spin: in a tick. up:
// how high off the floor it is. piece: which of its kind's broken pieces it is, for one that is no longer whole.
export interface Thing { name: string; kind: string; piece?: number; at: [number, number]; was: [number, number];
  turn: number; before: number; up: number; high: number; rises: number; going: [number, number]; spin: number;
  rounds: readonly Point[]; round: number; foot: Point; weight: number; hp: number; left: number; hard: number;
  ac: number; awake: boolean; moved: boolean }

// How a thing loose on a floor is made from its record, and broken, and where it stands.
export class ArenaThings {
  static of({ name, kind, at, turn, foot, high, of, weight }: Loose): Thing {
    const { hard, each, thick } = stuffs[of] ?? stuffs.wood!;
    const across = typeof foot === 'number' ? [foot * 2, foot * 2] as const : foot, now = turn * Math.PI / 8;
    const hp = Math.max(1, Math.round(each * thick)), size = Math.max(across[0], across[1]);
    return { ...this.made(name, kind, at), turn: now, before: now, high, ...this.rounds(across), foot: across,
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
    return pieces.map(({ lies, high, weight }, i) => ({ ...this.made(`${of.name}/${i}`, of.kind, of.at), piece: i,
      turn: of.turn, before: of.turn, high, rounds: [[0, 0]], round: Math.max(0.05, Math.min(lies[0], lies[1]) / 2),
      foot: lies, weight, hp: 0, left: 0, hard: 0, ac: 5, awake: true, going: [...of.going], moved: true }));
  }
  // Where its circles are now.
  static feet({ at: [x, y], turn, rounds }: Thing): Point[] {
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    return rounds.map(([a, b]) => [x + a * c - b * s, y + a * s + b * c]);
  }
  // Its picture's own outline where it was first put; and where it has moved, the line about its foot and its top.
  static outline(t: Thing, first: Pointed): Pointed {
    if (!t.moved) { return first; }
    const [w, h] = t.foot, [c, s] = [Math.cos(t.turn), Math.sin(t.turn)], line: Point[] = [], [x, y] = t.at;
    for (const [a, b] of [[-w, -h], [w, -h], [w, h], [-w, h]] as const) {
      const at: Point = [x + (a * c - b * s) / 2, y + (a * s + b * c) / 2 - t.up];
      line.push(at, [at[0], at[1] - t.high]);
    }
    const [bx, by] = [Math.max(w, h) / 2, Math.max(w, h) / 2];
    return { ...first, at: [x - bx, y - by, bx * 2, by * 2], outline: this.hull(line) };
  }
  // The line drawn tight about so many points.
  private static hull(points: readonly Point[]): Point[] {
    const all = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    return [...this.half(all), ...this.half(all.reverse())];
  }
  private static half(all: readonly Point[]): Point[] {
    const out: Point[] = [];
    for (const p of all) {
      while (out.length > 1 && this.turned(out.at(-2)!, out.at(-1)!, p) <= 0) { out.pop(); }
      out.push(p);
    }
    return out.slice(0, -1);
  }
  private static turned([ax, ay]: Point, [bx, by]: Point, [x, y]: Point): number {
    return (bx - ax) * (y - ay) - (by - ay) * (x - ax);
  }
  // Its picture: itself, or the piece it is.
  static look({ kind, piece }: Thing, kinds: Readonly<Record<string, LooseKind>>): Piece | LooseKind | undefined {
    return piece === undefined ? kinds[kind] : kinds[kind]?.broken?.[piece];
  }
}

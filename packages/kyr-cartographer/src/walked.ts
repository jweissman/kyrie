import type { Point } from './plan-types';
import { Scan } from './scan';

// A floor as it is drawn: which of its points can be stood on, row by row; the rooms, each by the shapes that are
// its floor and what is cut out of the middle of it; the squares where one way goes over another and none turns off;
// and how uneven its walls are, in points.
export interface WalkedFloor { wide: number; tall: number; unit: number; left: number; top: number; ground: Uint8Array;
  rooms: readonly { id: string; shapes: readonly (readonly Point[])[]; cut?: readonly (readonly Point[])[] }[];
  over: readonly Point[]; uneven: number }
// A way as the record has it: the rooms it joins; one alone where it goes off the floor.
export interface WalkedWay { id: string; joins: readonly string[] }

// A floor walked, point by point: out of each room by whatever is open, and where that comes to.
export class Walked {
  // Which room each point is in, counted from 1; and which crossing it is at.
  private readonly room: Int16Array;
  private readonly at: Int16Array;
  private constructor(private readonly floor: WalkedFloor) {
    const { wide, tall, rooms, over, unit, left, top } = floor;
    this.room = new Int16Array(wide * tall); this.at = new Int16Array(wide * tall);
    for (const [i, { shapes, cut = [] }] of rooms.entries()) {
      const out = new Uint8Array(cut.length ? wide * tall : 0);
      for (const line of cut) { this.each(line, (from, to) => { out.fill(1, from, to); }); }
      for (const shape of shapes) { this.fill(shape, i + 1, out); }
    }
    for (const [i, [x, y]] of over.entries()) {
      const [l, t] = [Math.round((x - left) * unit), Math.round((y - top) * unit)];
      for (let j = t; j < t + unit; j++) { this.at.fill(i + 1, j * wide + l, j * wide + l + unit); }
    }
    this.grown(floor.uneven);
  }
  private each(line: readonly Point[], put: (from: number, to: number) => void): void {
    const { wide, tall, unit, left, top } = this.floor;
    Scan.each(line.map(([x, y]): Point => [(x - left) * unit, (y - top) * unit]), [wide, tall], put);
  }
  private fill(line: readonly Point[], as: number, out: Uint8Array): void {
    const { floor: { ground }, room } = this;
    this.each(line, (from, to) => { for (let s = from; s < to; s++) { if (ground[s] && !out[s]) { room[s] = as; } } });
  }
  // The unevenness of a room's wall is the room: what is open within so many points of its floor, and is no crossing.
  private grown(far: number): void {
    const { floor: { wide, ground }, room, at } = this, beside = [1, -1, wide, -wide];
    let edge: number[] = [];
    for (let s = 0; far && s < room.length; s++) {
      if (room[s] && beside.some(d => ground[s + d] && !room[s + d])) { edge.push(s); }
    }
    for (let i = 0; i < far; i++) {
      const next: number[] = [];
      for (const s of edge) {
        for (const d of beside) {
          const n = s + d;
          if (ground[n] && !room[n] && !at[n]) { room[n] = room[s]!; next.push(n); }
        }
      }
      edge = next;
    }
  }
  // What is wrong with the drawing, in words; nothing where it is true.
  static wrong(floor: WalkedFloor, ways: readonly WalkedWay[]): string[] {
    const walked = new Walked(floor), { drawn, touching } = walked.walk(), wrong: string[] = [];
    for (const pair of touching) { wrong.push(`${pair.replace(' ', ' and ')} are drawn as one room`); }
    const left = drawn.map(rooms => [...rooms].sort().join(' '));
    for (const { id, joins } of ways) {
      const as = [...new Set(joins)].sort().join(' '), i = left.indexOf(as);
      if (i < 0) { wrong.push(`${id} is not open in the drawing from ${joins.join(' to ')}`); } else { left.splice(i, 1); }
    }
    // What goes from a room no farther than the unevenness of its wall is nothing; between two it is a way.
    for (const rooms of left.filter(r => r.includes(' '))) {
      wrong.push(`The drawing has a way between ${rooms.replaceAll(' ', ' and ')} that there is not`);
    }
    return wrong;
  }
  // Each part of what is open and is in no room, and which rooms it comes to; and any two rooms with no wall between.
  private walk(): { drawn: Set<string>[]; touching: Set<string> } {
    const { floor: { ground, wide }, room } = this, seen = new Uint8Array(ground.length * 2), drawn: Set<string>[] = [];
    const touching = new Set<string>();
    for (let s = 0; s < ground.length; s++) {
      if (!ground[s]) { continue; }
      if (room[s]) {
        for (let n = s + 1, i = 0; i < 2; i++, n = s + wide) {
          if (room[n] && room[n] !== room[s]) { touching.add([this.id(s), this.id(n)].sort().join(' ')); }
        }
      } else if (!seen[s] && !this.at[s]) { drawn.push(this.part(s, seen)); }
    }
    return { drawn, touching };
  }
  private id(s: number): string { return this.floor.rooms[this.room[s]! - 1]!.id; }
  // All that can be come to from a point without going through a room. At a crossing one goes on as one came, across
  // the page or down it: seen keeps the two apart.
  private part(from: number, seen: Uint8Array): Set<string> {
    const { floor: { ground, wide }, room, at } = this, rooms = new Set<number>(), left = [from * 2];
    const steps = [1, -1, wide, -wide];
    seen[from] = 1;
    for (let state = left.pop(); state !== undefined; state = left.pop()) {
      const s = state >> 1, down = state & 1;
      for (let i = 0; i < 4; i++) {
        const n = s + steps[i]!, along = i >> 1;
        if (!ground[n] || (at[s] && at[n] !== at[s] && along !== down)) { continue; }
        if (room[n]) { rooms.add(room[n]!); continue; }
        const as = at[n] ? at[s] ? down : along : 0, key = as * ground.length + n;
        if (!seen[key]) { seen[key] = 1; left.push(n * 2 + as); }
      }
    }
    return new Set([...rooms].map(n => this.floor.rooms[n - 1]!.id));
  }
}

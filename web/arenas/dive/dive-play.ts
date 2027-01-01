import type { Point } from 'kyr-cartographer';
import type { ArenaGround } from '../arena-ground';
import { HallBolts } from '../hall/hall-bolts';
import { DiveMover } from './dive-mover';
import { DivePlaces } from './dive-places';
import type { Asked, Came, Ended, Said, Stands, Turn } from '../../../src/dive/dive-told';

// A number over somebody, of what a blow took.
export interface Lost { at: Point; digits: readonly number[]; since: number }
// What is still to be done of the turn that is seen, and when: a blow begun; what came of it; and everybody in place.
interface Due { after: number; turn: Turn; does: 'begins' | 'lands' | 'stands' }
// The dive as it is seen: what the worker told, played one piece after another, each turn as long as what came of it is
// worth; and it waits wherever something is asked.
export class DivePlay {
  readonly people = new Map<string, DiveMover>();
  readonly bolts = new HallBolts(this.where.bind(this));
  losses: Lost[] = [];
  stands: readonly Stands[] = [];
  lines: string[] = [];
  room?: { n: number; name: string };
  asked?: Asked;
  ended?: Ended;
  // Whose stone it is that moves them, and which, while it is seen.
  moved?: { id: string; of: string; left: number };
  // It is told as fast as it can be read, or so many times as fast.
  fast = 1;
  private readonly told: Said[] = [];
  private readonly places: DivePlaces;
  private own = new Map<string, Point>();
  private wait = 0;
  private due: Due[] = [];
  private bolt = 0;
  // How long a turn is seen: one that misses, one that lands, one that brings somebody down, and how much longer one
  // that a stone moved them to; and how soon after its
  // beginning a blow lands.
  private static readonly long = { misses: 420, lands: 760, falls: 1150, guards: 620, moved: 1100 } as const;
  private static readonly lands = 260;
  // How many squares of their way to a room are seen.
  private static readonly walk = 5;
  constructor(private readonly ground: ArenaGround) { this.places = new DivePlaces(ground); }
  private where(id: string): Point | undefined { return this.people.get(id)?.at; }
  // An end that is told again, with more known of it, is told in the place of itself.
  hears(said: Said): void {
    const last = this.told.at(-1);
    if ('ended' in said && last && 'ended' in last) { this.told.pop(); }
    if ('ended' in said && !this.told.length && this.ended) { this.ended = said.ended; return; }
    this.told.push(said);
  }
  clear(): void {
    this.people.clear();
    this.bolts.clear();
    [this.told.length, this.wait, this.due, this.losses, this.lines] = [0, 0, [], [], []];
    [this.stands, this.room, this.asked, this.ended, this.moved] = [[], undefined, undefined, undefined, undefined];
  }
  // Where the eye is: the middle of the room that is fought in, or of the four as they go to it.
  get middle(): Point {
    const ours = [...this.people.values()].filter(p => p.ours && p.fell === undefined);
    const n = ours.length || 1;
    const mean: Point = [ours.reduce((a, p) => a + p.at[0], 0) / n, ours.reduce((a, p) => a + p.at[1], 0) / n];
    const spot = this.room && DivePlaces.rooms[this.room.n];
    return spot && (!ours.length || Math.hypot(mean[0] - spot.at[0], mean[1] - spot.at[1]) < 4.5) ? spot.at : mean;
  }
  on(time: number): void {
    const ms = time * this.fast * (this.easy ? DivePlay.brisk : 1), walks = this.walking;
    for (const p of this.people.values()) { p.on(ms, walks ? DiveMover.speed.walk : DiveMover.speed.fight); }
    for (const { ends, way } of this.bolts.on(ms)) { if (ends.on) { this.struck(ends.on, way); } }
    for (const lost of this.losses) { lost.since += time; }
    this.losses = this.losses.filter(l => l.since < 900);
    if (this.moved && (this.moved.left -= ms) <= 0) { this.moved = undefined; }
    for (const d of this.due) { d.after -= ms; }
    const now = this.due.filter(d => d.after <= 0);
    this.due = this.due.filter(d => d.after > 0);
    for (const due of now) { this.does(due); }
    if (walks || (this.wait -= ms) > 0 || this.asked?.rows.length || this.ended || !this.told.length) { return; }
    this.asked = undefined;
    this.next(this.told.shift());
  }
  // Whether none of the four is in any trouble, and then a fight goes by the faster.
  private get easy(): boolean {
    return !this.moved && !!this.room && !this.walks && this.stands.every(s => !s.ours || !s.hp || s.hp > s.most / 2);
  }
  private static readonly brisk = 2;
  private walks = false;
  private get walking(): boolean {
    this.walks &&= [...this.people.values()].some(p => p.ours && !p.still);
    return this.walks;
  }
  private next(said?: Said): void {
    if (!said || 'ready' in said) { return; }
    if ('room' in said) { this.comes(said.room); return; }
    if ('asked' in said) {
      this.asked = said.asked;
      this.stands = said.asked.stands ?? this.stands;
      return;
    }
    if ('ended' in said) { this.ended = said.ended; return; }
    this.turn(said.turn);
  }
  // They walk to the next room, and those who wait there are seen as they come.
  private comes({ n, name, says, stands }: Extract<Said, { room: unknown }>['room']): void {
    this.own = this.places.all(n, stands);
    [this.room, this.stands, this.lines, this.walks] = [{ n, name }, stands, [says], true];
    for (const [id, p] of this.people) { if (!p.ours) { this.people.delete(id); } }
    const before = this.places.all(Math.max(0, n - 1), stands);
    for (const [i, s] of stands.entries()) {
      const at = this.own.get(s.id);
      if (!at) { continue; }
      const [x, y] = DivePlaces.starts, had = this.people.get(s.id);
      // Nobody is there yet where a dive begins, or is seen again from a room in the midst of it.
      const from = !s.ours ? at : n ? before.get(s.id) ?? at
        : this.ground.stood([x + 1 + i % 2, y - 0.4 + Math.floor(i / 2)]);
      const p = had ?? new DiveMover(from, s);
      this.people.set(s.id, p);
      if (s.ours) { this.nears(p, at); } else { p.faces(DivePlaces.rooms[n]!.at); }
    }
    this.wait = 200;
  }
  // The last of somebody's way to a place, and no more of it: from one room to another is a long walk, with nothing in
  // it to see.
  private nears(p: DiveMover, at: Point): void {
    const way = [p.at, ...this.ground.way(p.at, at)];
    let left = DivePlay.walk;
    for (let i = way.length - 1; i > 0; i--) {
      const [x, y] = way[i]!, [fx, fy] = way[i - 1]!, far = Math.hypot(fx - x, fy - y);
      if (far >= left) {
        p.at = [x + (fx - x) * left / far, y + (fy - y) * left / far];
        p.goes(way.slice(i));
        return;
      }
      left -= far;
    }
    p.goes(way.slice(1));
  }
  private turn(turn: Turn): void {
    const { by, at, how, came, says, stone, tells } = turn, p = this.people.get(by), to = this.people.get(at ?? '');
    const { lands, long } = DivePlay;
    this.lines = [...this.lines, ...stone ? [stone.says] : [], ...tells || stone ? [says] : []].slice(-40);
    this.wait = came.some(c => c.falls) ? long.falls : how === 'guards' ? long.guards
      : came.some(c => c.lost ?? c.mended) ? long.lands : long.misses;
    if (stone) {
      this.wait += long.moved;
      this.moved = { id: by, of: stone.of, left: this.wait };
    }
    if (p && to && how === 'strikes') {
      p.goes([DivePlaces.beside(p.at, to.at, /ogre|dire/.test(to.of + p.of) ? 1.5 : 0.95)]);
      this.due.push({ after: lands - 120, turn, does: 'begins' });
    }
    if (p && to && how === 'casts') {
      p.casting(to.at);
      if (p.ours !== to.ours) { this.looses(p, to); }
    }
    this.due.push({ after: lands, turn, does: 'lands' }, { after: this.wait - 40, turn, does: 'stands' });
  }
  private does({ does, turn: { by, at = '', came, stands } }: Due): void {
    const p = this.people.get(by), to = this.people.get(at);
    if (does === 'begins' && to) { p?.strikes(to.at); }
    if (does === 'lands') { this.lands(came, p); }
    if (does === 'stands') { this.stood(stands); }
  }
  private looses(from: DiveMover, to: DiveMover): void {
    const id = this.bolt++;
    this.bolts.looses({ kind: 'looses', bolt: id, ability: 'bolt', by: from.id, to: to.id, at: from.at }, { at: from.at, up: 1 });
    this.bolts.ends(id, { at: to.at, on: to.id, fell: [] });
  }
  private struck(id: string, way: Point): void {
    const p = this.people.get(id);
    if (p) { p.struck = { since: 0, way }; }
  }
  private lands(came: readonly Came[], by?: DiveMover): void {
    for (const { id, lost, falls } of came) {
      const p = this.people.get(id);
      if (!p) { continue; }
      if (lost) {
        const [x, y] = by ? [p.at[0] - by.at[0], p.at[1] - by.at[1]] : [1, 0], far = Math.hypot(x, y) || 1;
        this.struck(id, [x / far, y / far]);
        this.losses.push({ at: [p.at[0], p.at[1]], digits: [...String(lost)].map(Number), since: 0 });
      }
      if (falls) { p.fell = 0; }
    }
  }
  // Everyone in their place again once the turn is over, and whoever stands before another, before them.
  private stood(stands: readonly Stands[]): void {
    this.stands = stands;
    const room = this.room!.n, middle = DivePlaces.rooms[room]!.at;
    for (const s of stands) {
      const p = this.people.get(s.id), own = this.own.get(s.id);
      if (!p || !own || p.fell !== undefined) { continue; }
      const ward = s.before && this.own.get(s.before), at = ward ? this.places.before(room, ward) : own;
      if (Math.hypot(p.at[0] - at[0], p.at[1] - at[1]) > 0.1) { p.goes([at]); } else { p.faces(middle); }
    }
  }
}

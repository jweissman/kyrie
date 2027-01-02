import { HallClock } from './hall-clock';
import type { HallDraws } from './hall-draws';
import type { FoeKind } from './hall-types';

// What a wave asks of whoever plays (DR-745): that they clear a floor; turn; go round or through; come to those who
// keep off; keep a way open; choose whom first; fight one; or two of these at once.
export type Face = 'swarm' | 'pack' | 'file' | 'slings' | 'dead' | 'circle' | 'spear';
// From where those of a kind come: by the doors; from every side; from one side, or from two that are over against one
// another; or down from the gallery, at the walls.
export type From = 'doors' | 'about' | 'side' | 'sides' | 'gallery';
// Some who come in a wave. band: how many at each surge, at first; most: how many of them there may be at once; grows:
// how many times as many they come to be, at the most. once: only as the wave begins, and two of them when it has been
// before.
export interface Comers { kind: FoeKind; band: number; most: number; from: From; grows: number; once?: true }
// A wave, or the breath after it. n: which one it is, the first being one. faces: one, or two that help one another.
// from: since which tick; until: when the breath is over. turn: from which way those who come from one side do, as an
// angle. next: whoever comes after this breath, and from which way.
export interface Wave { n: number; faces: readonly Face[]; from: number; turn: number; most: number;
  breath?: { from: number; until: number } }

// Foes come in waves, each with a face of its own, and with a breath between them (DR-745, OR-14396).
export class HallWaves {
  // rats: how many of the rats that would come do so; own: whoever else it is made of.
  static readonly faces: Readonly<Record<Face, { rats: number; own: readonly Comers[] }>> = {
    swarm: { rats: 1.2, own: [] },
    pack: { rats: 0.8, own: [{ kind: 'wolf', band: 9, most: 20, from: 'sides', grows: 3 }] },
    file: { rats: 0.8, own: [{ kind: 'goblin', band: 12, most: 26, from: 'side', grows: 3 },
      { kind: 'archer', band: 3, most: 7, from: 'side', grows: 2.5 }] },
    slings: { rats: 0.9, own: [{ kind: 'slinger', band: 5, most: 10, from: 'gallery', grows: 2.5 },
      { kind: 'trapper', band: 3, most: 7, from: 'gallery', grows: 2.5 }] },
    dead: { rats: 0.65, own: [{ kind: 'zombie', band: 22, most: 50, from: 'about', grows: 1.6 },
      { kind: 'ogre', band: 1, most: 3, from: 'about', grows: 3 }] },
    circle: { rats: 0.8, own: [{ kind: 'adept', band: 2, most: 5, from: 'side', grows: 3 },
      { kind: 'gnoll', band: 5, most: 11, from: 'side', grows: 3 }] },
    spear: { rats: 0.4, own: [{ kind: 'captain', band: 1, most: 2, from: 'gallery', grows: 1, once: true },
      { kind: 'gnoll', band: 3, most: 6, from: 'side', grows: 3 }] },
  };
  // Whoever is at the head of each, once they come seasoned.
  static readonly heads: Readonly<Record<Face, FoeKind>> = { swarm: 'ogre', pack: 'wolf', file: 'goblin',
    slings: 'adept', dead: 'ogre', circle: 'gnoll', spear: 'gnoll' };
  // Two that help one another.
  private static readonly pairs: readonly (readonly [Face, Face])[] = [['file', 'slings'], ['dead', 'pack'],
    ['swarm', 'circle'], ['spear', 'slings'], ['dead', 'circle']];
  // For how long they come in; how many seconds from one surge to the next; and how long a wave is at the most, and the
  // breath after it, which is shorter by so much each time.
  static readonly lasts = { comes: 38, surge: 6, most: 47, captain: 80 } as const;
  private static readonly breath = { first: 20, less: 3, least: 8 } as const;
  // By which wave all have been met once.
  private static readonly met = 7;
  // Of all there were, what part may be left for the rest of them to run.
  private static readonly down = 0.25;
  // From when more and more of them come in each band, and how many seconds it takes to be as many again.
  private static readonly grows = { from: 60, as: 45 } as const;
  now: Wave;
  constructor(private readonly draws: HallDraws) {
    this.now = { n: 1, faces: this.faces(1), from: 0, turn: this.turn(1), most: 0 };
  }
  // In ticks.
  static breathes(n: number): number {
    const { first, less, least } = this.breath;
    return Math.max(least, first - less * (n - 1)) * HallClock.ticks;
  }
  private turn(n: number): number { return this.draws.of('turn', n) * 2 * Math.PI; }
  private mixed(name: string, of: readonly Face[]): Face[] {
    return [...of].sort((a, b) => this.draws.of(name, a) - this.draws.of(name, b));
  }
  // Which come as the wave of that number: at first each of them once, the quick and the plain before the dead and the
  // learned, and the one with the spear at the third minute; and then any, but none that was in the last.
  faces(n: number): readonly Face[] {
    const soon = this.mixed('soon', ['pack', 'file', 'slings']);
    const late = this.mixed('late', [soon[2]!, 'dead', 'circle']);
    const first: readonly Face[] = ['swarm', soon[0]!, soon[1]!, 'spear', ...late];
    if (n <= first.length) { return [first[n - 1]!]; }
    const last = this.faces(n - 1), { pairs } = HallWaves;
    const two = pairs.filter(pair => pair.every(f => !last.includes(f)));
    const all: (readonly Face[])[] = (Object.keys(HallWaves.faces) as Face[]).filter(f => !last.includes(f))
      .map(f => [f]);
    const some = n === first.length + 1 ? two : [...all, ...two];
    return some[Math.floor(this.draws.of('wave', n) * some.length)]!;
  }
  get quiet(): boolean { return !!this.now.breath; }
  // Whether they still come in.
  comes(tick: number): boolean { return !this.quiet && tick - this.now.from < HallWaves.lasts.comes * HallClock.ticks; }
  // What a tick does with the wave, where so many stand, and a captain or none: nothing, or its breath begins, or the
  // next of them does.
  on(tick: number, here: number, captain = false): 'breath' | 'wave' | undefined {
    const { now, now: { breath, from, n } } = this, { lasts, down } = HallWaves;
    if (breath) {
      if (tick < breath.until) { return undefined; }
      this.begins(n + 1, tick);
      return 'wave';
    }
    now.most = Math.max(now.most, here);
    const over = tick - from >= (captain ? lasts.captain : lasts.most) * HallClock.ticks;
    if (!over && (this.comes(tick) || captain || here > now.most * down)) { return undefined; }
    now.breath = { from: tick, until: tick + HallWaves.breathes(n) };
    return 'breath';
  }
  private begins(n: number, tick: number): void {
    this.now = { n, faces: this.faces(n), from: tick, turn: this.turn(n), most: 0 };
  }
  // The next comes at once; of its breath, what part was left.
  called(tick: number): number {
    const { breath } = this.now;
    if (!breath) { return 0; }
    const left = (breath.until - tick) / (breath.until - breath.from);
    breath.until = tick;
    return left;
  }
  // Whoever comes after this one, and from which way.
  get next(): Pick<Wave, 'faces' | 'turn'> {
    const n = this.now.n + 1;
    return { faces: this.faces(n), turn: this.turn(n) };
  }
  // As a run stands that is taken up so late: in the wave that it would have come to, which begins then.
  follows(tick: number): void {
    let n = 1;
    for (let at = 0; (at += HallWaves.lasts.most * HallClock.ticks + HallWaves.breathes(n)) <= tick;) { n++; }
    this.begins(n, tick);
  }
  // What part of the rats come, and the others who do at a tick, each so many, with so many of a kind here.
  get rats(): number { return Math.max(...this.now.faces.map(f => HallWaves.faces[f].rats)); }
  surges(tick: number, here: (kind: FoeKind) => number): (Pick<Comers, 'kind' | 'from'> & { many: number })[] {
    const { now: { faces, from, n } } = this, { lasts: { surge }, grows } = HallWaves;
    if (!this.comes(tick) || (tick - from) % (surge * HallClock.ticks)) { return []; }
    const times = Math.max(1, 1 + (tick / HallClock.ticks - grows.from) / grows.as);
    return faces.flatMap(f => HallWaves.faces[f].own).map(({ kind, band, most, from: where, grows: by, once }) => {
      if (once) { return { kind, from: where, many: tick > from ? 0 : n > HallWaves.met ? most : band }; }
      const as = Math.min(by, times) / (faces.length > 1 ? 1.5 : 1), room = Math.round(most * as) - here(kind);
      return { kind, from: where, many: Math.max(0, Math.min(Math.round(band * as), room)) };
    });
  }
}

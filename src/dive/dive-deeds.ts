import type { Turn } from './dive-told';

// What one of the four did in a room: what they struck for and how many they felled; what they took; for each of the
// others how many blows they stood in the way of and what those took, and how often they mended them and how much; and
// what life they had left at the end of it.
export interface Deeds { struck: number; felled: number; took: number; left: number;
  before: Map<string, { times: number; took: number }>; mended: Map<string, { times: number; much: number }> }
// One room of it: what each did there; what life its foes had left between them; and all that was seen, in order.
interface Room { deeds: Map<string, Deeds>; foes: number; seen: string[] }
// What each of the four has done in a dive, a room at a time, by what was seen of it: so it is told at its end, and not
// by a score.
export class DiveDeeds {
  private constructor(readonly rooms: Room[]) {}
  static none(): DiveDeeds { return new DiveDeeds([]); }
  // As it had been once so many rooms were done.
  upTo(rooms: number): DiveDeeds { return new DiveDeeds(this.rooms.slice(0, rooms)); }
  static of(room: Room | undefined, id: string): Deeds { return room?.deeds.get(id) ?? this.nothing(); }
  private static nothing(): Deeds {
    return { struck: 0, felled: 0, took: 0, left: 1, before: new Map(), mended: new Map() };
  }
  private in(room: number, id: string): Deeds {
    const one = this.rooms[room] ??= { deeds: new Map<string, Deeds>(), foes: 0, seen: [] };
    const had = DiveDeeds.of(one, id);
    one.deeds.set(id, had);
    return had;
  }
  saw(room: number, { by, came, at, meant, stands, says }: Turn): void {
    const ours = new Set(stands.filter(s => s.ours).map(s => s.id));
    for (const { id, hp } of stands.filter(s => s.ours)) { this.in(room, id).left = hp; }
    this.rooms[room]!.foes = stands.reduce((n, s) => n + (s.ours ? 0 : s.hp), 0);
    this.rooms[room]!.seen.push(says);
    for (const { id, lost = 0, mended = 0, falls } of came) {
      if (ours.has(id)) {
        this.in(room, id).took += lost;
        if (mended && ours.has(by)) { this.mends(room, [by, id], mended); }
      } else if (ours.has(by)) {
        const one = this.in(room, by);
        one.struck += lost;
        one.felled += Number(!!falls);
      }
    }
    if (meant && at && ours.has(at)) { this.stands(room, [at, meant], came.find(c => c.id === at)?.lost ?? 0); }
  }
  private mends(room: number, [by, id]: readonly [string, string], much: number): void {
    const { mended } = this.in(room, by), had = mended.get(id) ?? { times: 0, much: 0 };
    mended.set(id, { times: had.times + 1, much: had.much + much });
  }
  private stands(room: number, [by, id]: readonly [string, string], took: number): void {
    const { before } = this.in(room, by), had = before.get(id) ?? { times: 0, took: 0 };
    before.set(id, { times: had.times + 1, took: had.took + took });
  }
  // What one of them did in all the rooms, the most telling of it alone.
  told(id: string): string {
    const all = this.rooms.map(room => DiveDeeds.of(room, id)), out: string[] = [];
    const before = all.reduce((n, d) => n + [...d.before.values()].reduce((m, b) => m + b.times, 0), 0);
    const mended = all.reduce((n, d) => n + [...d.mended]
      .reduce((m, [who, { much }]) => m + (who === id ? 0 : much), 0), 0);
    const [felled, struck, took] = (['felled', 'struck', 'took'] as const).map(k => all.reduce((n, d) => n + d[k], 0));
    if (before) { out.push(`stood in the way of ${before} ${before === 1 ? 'blow' : 'blows'}`); }
    if (mended) { out.push(`mended ${mended}`); }
    out.push(felled ? `felled ${felled}` : `struck for ${struck}`, `took ${took}`);
    return out.join(', ');
  }
}

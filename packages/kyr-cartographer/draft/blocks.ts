import type { Box, Point, Side } from '../src/index';
import type { StandRoom, StandWay } from './stander';

// Rooms that stand up together: where each is from the corner of them all, and the doors between them; the first is the
// one they are come to by, on the side turned to whoever comes.
export interface Block { first: string; size: Point; at: Map<string, Box>; doors: { way: StandWay; at: Point; from: string }[] }
type Near = ReadonlyMap<string, readonly { to: string; way: StandWay }[]>;

// Rooms joined in a ring stand about open ground: walks about the garth of a cloister, and ranges about a court.
export class Blocks {
  static of(rooms: readonly StandRoom[], by: Near, parent: ReadonlyMap<string, StandWay | undefined>, order: readonly string[]): Block[] {
    const room = new Map(rooms.map(r => [r.id, r])), used = new Set<string>(), out: Block[] = [], late = new Map(order.map((id, i) => [id, i]));
    const up = (id: string): string | undefined => { const w = parent.get(id); return w && (w.a === id ? w.b : w.a); };
    const line = (id: string): string[] => { const l = [id]; for (let u = up(id); u !== undefined; u = up(u)) { l.push(u); } return l; };
    const tree = new Set([...parent.values()].map(w => w?.id)), seen = new Set<string>();
    for (const near of by.values()) { for (const { way } of near) {
      if (tree.has(way.id) || seen.has(way.id)) { continue; }
      seen.add(way.id);
      const a = line(way.a), b = line(way.b), top = a.find(id => b.includes(id));
      if (top === undefined) { continue; }
      // From the room it is come to by, round by the one side and back by the other.
      const ring = [...a.slice(0, a.indexOf(top) + 1).reverse(), ...b.slice(0, b.indexOf(top))];
      if (ring.some(id => used.has(id) || room.get(id)!.pinned)) { continue; }
      const block = ring.every(id => room.get(id)!.run_about) ? ring.length === 4 && this.cloister(ring, room, by)
        : room.get(top)!.open && ring.length >= 4 && ring.length <= 7 && ring.slice(1).filter(id => !room.get(id)!.open).length >= 3 && this.court(ring, room, by);
      if (block) { out.push(block); for (const id of block.at.keys()) { used.add(id); } }
    } }
    void late;
    return out;
  }
  private static way(by: Near, a: string, b: string): StandWay { return by.get(a)!.find(n => n.to === b)!.way; }
  // Four walks, the first of them before whoever comes, and the open ground they go round.
  private static cloister(ring: readonly string[], room: ReadonlyMap<string, StandRoom>, by: Near): Block {
    const deep = 3, wants = (id: string): number => 5 * (by.get(id)!.length - 1) + 1;
    const garth = ring.flatMap(id => by.get(id)!.filter(n => room.get(n.to)!.open && by.get(n.to)!.length === 1).map(n => ({ id: n.to, from: id, way: n.way })))[0];
    const [s, w, n, e] = ring as [string, string, string, string], wide = Math.max(11, wants(s) - 8, wants(n) - 8), tall = Math.max(9, wants(w), wants(e)), all = wide + 2 * deep + 2;
    const at = new Map<string, Box>([[s, [0, tall + deep + 2, all, deep]], [w, [0, deep + 1, deep, tall]], [n, [0, 0, all, deep]], [e, [all - deep, deep + 1, deep, tall]]]);
    const doors = [{ way: this.way(by, s, w), at: [1, tall + deep + 1], from: s }, { way: this.way(by, w, n), at: [1, deep], from: w },
      { way: this.way(by, n, e), at: [all - 2, deep], from: n }, { way: this.way(by, e, s), at: [all - 2, tall + deep + 1], from: e }] as { way: StandWay; at: Point; from: string }[];
    if (garth) {
      at.set(garth.id, [deep + 1, deep + 1, wide, tall]);
      const mx = deep + 1 + (wide >> 1), my = deep + 1 + (tall >> 1), [bx, by_] = ({ [s]: [mx, tall + deep + 1], [w]: [deep, my], [n]: [mx, deep], [e]: [all - deep - 1, my] } as Record<string, Point>)[garth.from]!;
      doors.push({ way: garth.way, at: [bx, by_], from: garth.from });
    }
    return { first: s, size: [all, tall + 2 * deep + 2], at, doors };
  }
  // A court open to whoever comes, with a range on either side of it and one across its end.
  private static court(ring: readonly string[], room: ReadonlyMap<string, StandRoom>, by: Near): Block {
    const [court, ...rest] = ring as [string, ...string[]], long = (id: string): number => { const r = room.get(id)!; return Math.max(...r.size, r.per ? 4.4 * by.get(id)!.length : 0); };
    const deep = (ids: readonly string[]): number => Math.min(7, Math.max(...ids.map(id => Math.min(...room.get(id)!.size))));
    // What stands across the end is the greatest that has a room on either side of it.
    const foot = rest.slice(1, -1).reduce((p, q) => long(q) * deep([q]) > long(p) * deep([p]) ? q : p), i = rest.indexOf(foot);
    const left = rest.slice(0, i), right = rest.slice(i + 1).reverse(), [cw, ch] = room.get(court)!.size;
    const sum = (ids: readonly string[]): number => ids.reduce((n, id) => n + Math.ceil(long(id)) + 1, -1);
    const [dl, dr, df] = [deep(left), deep(right), deep([foot])], tall = Math.max(ch, sum(left), sum(right)), wide = Math.max(cw, Math.ceil(long(foot)) - dl - dr - 2);
    const all = dl + dr + wide + 2, at = new Map<string, Box>([[court, [dl + 1, df + 1, wide, tall]], [foot, [0, 0, all, df]]]), doors: { way: StandWay; at: Point; from: string }[] = [];
    for (const [ids, x, d] of [[left, 0, dl], [right, dl + wide + 2, dr]] as const) {
      const spare = tall - sum(ids); let bottom = df + 1 + tall;
      for (const [k, id] of ids.entries()) {
        const h = Math.ceil(long(id)) + (Math.floor(spare / ids.length) + (k < spare % ids.length ? 1 : 0));
        at.set(id, [x, bottom - h, d, h]);
        if (!k) { doors.push({ way: this.way(by, court, id), at: [x ? x - 1 : d, bottom - h + (h >> 1)], from: court }); }
        else { doors.push({ way: this.way(by, ids[k - 1]!, id), at: [x + (d >> 1), bottom], from: ids[k - 1]! }); }
        bottom -= h + 1;
      }
      doors.push({ way: this.way(by, ids.at(-1)!, foot), at: [x + (d >> 1), df], from: ids.at(-1)! });
    }
    return { first: court, size: [all, df + 1 + tall], at, doors };
  }
  // The same turned so that its first room is toward whoever comes from a side; and the same the other way about.
  static turned(block: Block, side: Side, mirror: boolean): Block {
    const [W, H] = block.size, box = ([x, y, w, h]: Box): Box => {
      const u = mirror ? W - x - w : x;
      return side === 3 ? [u, y, w, h] : side === 0 ? [H - y - h, u, h, w] : side === 1 ? [W - u - w, H - y - h, w, h] : [y, W - u - w, h, w];
    };
    return { ...block, size: side % 2 ? [W, H] : [H, W], at: new Map([...block.at].map(([id, b]) => [id, box(b)])),
      doors: block.doors.map(d => { const [x, y] = box([...d.at, 1, 1] as unknown as Box); return { ...d, at: [x, y] as const }; }) };
  }
}

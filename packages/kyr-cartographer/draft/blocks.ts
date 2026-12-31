import type { Box, Point, Side } from '../src/index';
import type { StandRoom, StandWay } from './stander';

// Rooms that stand up together: where each is from the corner of them all, and the doors between them; the first is the
// one they are come to by, on the side turned to whoever comes.
export interface Block { first: string; size: Point; at: Map<string, Box>; doors: { way: StandWay; at: Point; from: string; more?: Point[] }[]; yards?: Box[]; front?: number }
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
      const walk = (id: string): boolean => !!room.get(id)!.run_about;
      const block = ring.every(walk) ? ring.length === 4 && this.cloister(ring, room, by)
        : ring.length === 6 && [0, 1, 3, 5].every(i => walk(ring[i]!)) && [2, 4].every(i => room.get(ring[i]!)!.per) ? this.houses(ring, room, by)
        : room.get(top)!.open && ring.length >= 4 && ring.length <= 7 && ring.slice(1).filter(id => !room.get(id)!.open).length >= 3 && this.court(ring, room, by);
      if (block) { out.push(block); for (const id of block.at.keys()) { used.add(id); } }
    } }
    void late;
    // What is come in by, and the hall behind it with a room on either hand.
    const gate = rooms[0]!.id, hall = by.get(gate)!.length === 1 ? by.get(gate)![0]!.to : undefined, arms = (hall ? by.get(hall)! : []).filter(n => by.get(n.to)!.length === 1 && n.to !== gate).map(n => n.to);
    if (hall && arms.length === 2 && !used.has(hall)) { const b = this.gatehouse([gate, hall, ...arms as [string, string]], by); out.push(b); for (const q of b.at.keys()) { used.add(q); } }
    // Open ground with one walk over it and another over that.
    for (const id of order) {
      const own = by.get(id)!, m = room.get(id)!.open && own.find(n => room.get(n.to)!.run_about && up(n.to) === id)?.to;
      const h = m && by.get(m)!.find(n => room.get(n.to)!.run_about && up(n.to) === m)?.to;
      if (!m || !h || [id, m, h].some(q => used.has(q))) { continue; }
      const b = this.terraces([id, m, h], by); out.push(b); for (const q of b.at.keys()) { used.add(q); }
    }
    for (const id of order.slice(1)) {
      const ids = by.get(id)!.map(n => n.to).filter(q => by.get(q)!.length === 1 && !used.has(q) && up(q) === id), hub = room.get(id)!;
      if (used.has(id) || hub.open || hub.round || hub.apse || hub.run_about && !hub.per || ids.length < 2 || ids.some(q => room.get(q)!.round || room.get(q)!.open)) { continue; }
      out.push(this.suite(id, ids, room, by)); used.add(id); for (const q of ids) { used.add(q); }
    }
    return out;
  }
  // Whether the first room of some is at the edge of them all that is toward whoever comes from a side.
  static near({ first, at, size: [W, H] }: Block, side: Side): boolean {
    const [x, y, w, h] = at.get(first)!;
    return side === 0 ? x === 0 : side === 1 ? y === 0 : side === 2 ? x + w === W : y + h === H;
  }
  private static way(by: Near, a: string, b: string): StandWay { return by.get(a)!.find(n => n.to === b)!.way; }
  private static gatehouse([g, h, a, b]: readonly [string, string, string, string], by: Near): Block {
    const at = new Map<string, Box>([[g, [6, 7, 7, 4]], [h, [6, 0, 7, 6]], [a, [0, 0, 5, 6]], [b, [14, 0, 5, 6]]]);
    return { first: g, size: [19, 11], at, front: 6, doors: [{ way: this.way(by, g, h), at: [9, 6], from: g }, { way: this.way(by, h, a), at: [5, 3], from: h }, { way: this.way(by, h, b), at: [13, 3], from: h }] };
  }
  // Two houses side by side, a wing for each with its cells along the outside of it, a walk across between the wings and
  // another at their feet: so the walks go round a garth, and what is common to both stands between the wings.
  private static houses(ring: readonly string[], room: ReadonlyMap<string, StandRoom>, by: Near): Block {
    const [s, wl, l, n, r, wr] = ring as [string, string, string, string, string, string], deep = 3, tall = 11;
    const ends = (id: string): string[] => by.get(id)!.filter(q => by.get(q.to)!.length === 1 && !room.get(q.to)!.round).map(q => q.to);
    const mid = by.get(n)!.map(q => q.to).filter(q => !ring.includes(q)).sort((p, q) => Math.min(...room.get(q)!.size) - Math.min(...room.get(p)!.size));
    const wide = Math.max(15, mid.reduce((k, q) => k + Math.min(...room.get(q)!.size) + 1, -1)), cells = [l, r].map(ends);
    const long = Math.max(20, ...cells.map(c => c.reduce((k, q) => k + room.get(q)!.size[0] + 1, -1))), side = Math.max(...cells.flat().map(q => room.get(q)!.size[1]), 0), x0 = side ? side + 1 : 0;
    const all = wide + 2 * deep + 2, top = long + 1 + tall + 1, W = all + 2 * x0;
    const rows: [string, Box][] = [[s, [0, top, all, deep]], [wl, [0, long + 1, deep, tall]], [wr, [all - deep, long + 1, deep, tall]], [l, [0, 0, deep, long]], [r, [all - deep, 0, deep, long]], [n, [deep + 1, long - deep, wide, deep]]];
    const at = new Map<string, Box>(rows.map(([id, [x, y, w, h]]) => [id, [x + x0, y, w, h]]));
    const doors = ([[s, wl, 1, top - 1], [wl, l, 1, long], [l, n, deep, long - 2], [n, r, all - deep - 1, long - 2], [r, wr, all - 2, long], [wr, s, all - 2, top - 1]] as const).map(([p, q, x, y]) => ({ way: this.way(by, p, q), at: [x + x0, y] as Point, from: p as string }));
    for (const [i, ids] of cells.entries()) {
      for (const [id, y, h] of this.row(ids, long, room)) { at.set(id, [i ? x0 + all + 1 : 0, y, side, h]); doors.push({ way: this.way(by, i ? r : l, id), at: [i ? x0 + all : x0 - 1, y + (h >> 1)], from: i ? r : l }); }
    }
    let x = x0 + deep + 1, up = 0, spare = wide - mid.reduce((k, q) => k + Math.min(...room.get(q)!.size) + 1, -1);
    for (const q of mid) { const [h, w] = room.get(q)!.size as [number, number], own = w + (q === mid.at(-1) ? spare : 0); at.set(q, [x, long - deep - 1 - h, own, h]); up = Math.min(up, long - deep - 1 - h); doors.push({ way: this.way(by, n, q), at: [x + (own >> 1), long - deep - 1], from: n }); x += own + 1; }
    // The church may go out past the wings.
    if (up < 0) { for (const [id, [p, q, w, h]] of at) { at.set(id, [p, q - up, w, h]); } for (const d of doors) { d.at = [d.at[0], d.at[1] - up]; } }
    return { first: s, size: [W, top + deep - up], at, doors, yards: [[x0 + deep + 1, long + 1 - up, wide, tall]] };
  }
  // Rooms in a row along another, as long together as it is: the name of each, where it begins and how long it is.
  private static row(ids: readonly string[], long: number, room: ReadonlyMap<string, StandRoom>): [string, number, number][] {
    const own = ids.map(id => room.get(id)!.size[0]), spare = long - own.reduce((n, w) => n + w + 1, -1);
    let at = 0;
    return ids.map((id, i) => { const w = own[i]! + Math.floor(spare / ids.length) + (i < spare % ids.length ? 1 : 0), from = at; at += w + 1; return [id, from, w]; });
  }
  // A room with others in a row along it that are come to from it alone.
  private static suite(hub: string, ids: readonly string[], room: ReadonlyMap<string, StandRoom>, by: Near): Block {
    const { size: [a, h] } = room.get(hub)!, long = Math.max(a, ids.reduce((n, id) => n + room.get(id)!.size[0] + 1, -1)), deep = Math.max(...ids.map(id => room.get(id)!.size[1]));
    const at = new Map<string, Box>([[hub, [0, deep + 1, long, h]]]), doors: Block['doors'] = [];
    for (const [id, x, w] of this.row(ids, long, room)) { at.set(id, [x, 0, w, deep]); doors.push({ way: this.way(by, hub, id), at: [x + (w >> 1), deep], from: hub }); }
    return { first: hub, size: [long, deep + 1 + h], at, doors };
  }
  // A garden, a walk across the head of it, and another over that with a terrace of open ground between.
  private static terraces([g, m, h]: readonly [string, string, string], by: Near): Block {
    const deep = 3, wide = 16, out = 6, bank = 4, all = wide + 2 * out, y = 2 * deep + bank + 2;
    const at = new Map<string, Box>([[g, [out, y + 1, wide, 9]], [m, [0, y - deep, all, deep]], [h, [out, 0, wide, deep]]]), cx = all >> 1;
    return { first: g, size: [all, y + 10], at, yards: [[out, deep + 1, cx - out - 1, bank], [cx + 2, deep + 1, out + wide - cx - 2, bank]],
      doors: [{ way: this.way(by, g, m), at: [cx, y], from: g }, { way: this.way(by, m, h), at: [cx, deep + bank + 1], from: m, more: Array.from({ length: bank + 1 }, (_, i): Point => [cx, deep + bank - i]) }] };
  }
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
    const [court, ...rest] = ring as [string, ...string[]], long = (id: string): number => { const r = room.get(id)!; return Math.max(r.open ? Math.min(...r.size) : Math.max(...r.size), r.per ? 4.4 * by.get(id)!.length : 0); };
    const deep = (ids: readonly string[]): number => Math.min(7, Math.max(...ids.map(id => Math.min(...room.get(id)!.size))));
    // What stands across the end is the greatest that has a room on either side of it.
    const foot = rest.slice(1, -1).reduce((p, q) => long(q) * deep([q]) > long(p) * deep([p]) ? q : p), i = rest.indexOf(foot);
    const left = rest.slice(0, i), right = rest.slice(i + 1).reverse(), extra = new Set(by.get(court)!.map(n => n.to).filter(id => !ring.includes(id) && room.get(id)!.open));
    for (const id of extra) { (left.length > right.length ? right : left).unshift(id); }
    const [cw, ch] = room.get(court)!.size;
    const sum = (ids: readonly string[]): number => ids.reduce((n, id) => n + Math.ceil(long(id)) + 1, -1);
    const [dl, dr, df] = [deep(left), deep(right), deep([foot])], tall = Math.max(ch, sum(left), sum(right)), wide = Math.max(cw, Math.ceil(long(foot)) - dl - dr - 2);
    const all = dl + dr + wide + 2, at = new Map<string, Box>([[court, [dl + 1, df + 1, wide, tall]], [foot, [0, 0, all, df]]]), doors: { way: StandWay; at: Point; from: string }[] = [];
    for (const [ids, x, d] of [[left, 0, dl], [right, dl + wide + 2, dr]] as const) {
      const spare = tall - sum(ids); let bottom = df + 1 + tall;
      for (const [k, id] of ids.entries()) {
        const h = Math.ceil(long(id)) + (Math.floor(spare / ids.length) + (k < spare % ids.length ? 1 : 0));
        at.set(id, [x, bottom - h, d, h]);
        if (!k || extra.has(ids[k - 1]!)) { doors.push({ way: this.way(by, court, id), at: [x ? x - 1 : d, bottom - h + (h >> 1)], from: court }); }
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
      ...block.yards && { yards: block.yards.map(box) },
      doors: block.doors.map(d => { const [x, y] = box([...d.at, 1, 1] as unknown as Box); return { ...d, at: [x, y] as const, ...d.more && { more: d.more.map((p): Point => { const [u, v] = box([...p, 1, 1] as unknown as Box); return [u, v]; }) } }; }) };
  }
}

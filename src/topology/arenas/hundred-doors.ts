import type { Point, StructureThing } from 'kyr-cartographer';
import { ArenaDraft } from './arena-draft';
import type { Arena } from './arena-types';

// A house of six-sided rooms, each against six more, with a way through most of the walls and no passage anywhere.
export class HundredDoors {
  private static readonly in = 7.1;
  private static readonly far = 8.2;
  static of(key: string): Arena {
    const d = new ArenaDraft(key, [138, 112]), rooms = this.rooms();
    for (const { id, at, flat } of rooms) { d.room(id, this.six(at, flat), { finish: d.chance.pick(`finish ${id}`, ['fair', 'paving', 'lime', 'setts', 'tiles']) }); }
    const open = this.ways(d, rooms);
    for (const { id, at, flat } of rooms) {
      this.within(d, id, at);
      if (flat) { d.gate([at[0], at[1] + (flat === 3 ? -6.2 : 6.2)], flat, { room: id }); }
    }
    for (const { id, at } of rooms.filter(r => r.side !== undefined && r.row % 2 === (r.side ? 0 : 0))) {
      const side = rooms.find(r => r.id === id)!.side!;
      d.gate([at[0] + (side ? -this.in : this.in), at[1]], side, { room: id });
    }
    const middle = rooms.reduce((a, b) => Math.hypot(b.at[0] - 69, b.at[1] - 56) < Math.hypot(a.at[0] - 69, a.at[1] - 56) ? b : a);
    return d.done({ kind: 'hundred-doors', name: 'The house of a hundred doors', start: [middle.at[0], middle.at[1] + 4],
      asks: `Small rooms, each with up to six doors, ${open} in all: a room is yours until the second door of it opens.` },
    { theme: 'temple', land: 'under', wall: 1.5, thick: 0.5 });
  }
  private static rooms(): { id: string; at: Point; row: number; flat?: 1 | 3; side?: 0 | 2 }[] {
    const out = [], across = this.in * 2 + 1, down = across * Math.sqrt(3) / 2;
    for (let row = 0; row < 7; row++) {
      const n = row % 2 ? 7 : 8;
      for (let i = 0; i < n; i++) {
        const at: Point = [Math.round((69 + (i - (n - 1) / 2) * across) * 100) / 100, Math.round((56 + (row - 3) * down) * 100) / 100];
        out.push({ id: `cell_${row}_${i}`, at, row, ...(row === 0 || row === 6) && i % 2 && { flat: row ? 1 as const : 3 as const },
          ...n === 8 && (i === 0 || i === n - 1) && { side: i ? 0 as const : 2 as const } });
      }
    }
    return out;
  }
  // Six-sided, with a point to the head of the page and one to its foot; the one or the other cut off where a gate is.
  private static six([x, y]: Point, flat?: 1 | 3): Point[] {
    const line = Array.from({ length: 6 }, (_, i): Point => [x + this.far * Math.sin(i * Math.PI / 3), y - this.far * Math.cos(i * Math.PI / 3)]);
    if (!flat) { return line; }
    const up = flat === 3 ? -1 : 1, off = this.far - 6.2, cut: Point[] = [-1, 1].map(s => [x - s * up * off * Math.sqrt(3), y + up * 6.2]);
    return flat === 3 ? [cut[0]!, cut[1]!, ...line.slice(1)].sort(() => 0).slice(0, 0).concat([cut[0]!, cut[1]!].sort((a, b) => a[0] - b[0]), line.slice(1))
      : [...line.slice(0, 3), ...cut.sort((a, b) => b[0] - a[0]), ...line.slice(4)];
  }
  // Through four walls of five, and through more where a room would have but two; told how many there are.
  private static ways(d: ArenaDraft, rooms: ReturnType<typeof HundredDoors.rooms>): number {
    const many = new Map<string, number>(), pairs = rooms.flatMap((a, i) => rooms.slice(i + 1)
      .filter(b => Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1]) < this.in * 2 + 2).map(b => [a, b] as const));
    let n = 0;
    for (const [a, b] of pairs) {
      const few = Math.min(many.get(a.id) ?? 0, many.get(b.id) ?? 0) < 2;
      if (!few && d.chance.of(`way ${a.id} ${b.id}`) > 0.72) { continue; }
      const [x, y] = [(a.at[0] + b.at[0]) / 2, (a.at[1] + b.at[1]) / 2], t = Math.atan2(b.at[1] - a.at[1], b.at[0] - a.at[0]);
      const [c, s] = [Math.cos(t), Math.sin(t)], on = (u: number, v: number): Point => [x + u * c - v * s, y + u * s + v * c];
      d.way(`way_${++n}`, [a.id, b.id], [on(-1.1, -1.6), on(1.1, -1.6), on(1.1, 1.6), on(-1.1, 1.6)]);
      for (const id of [a.id, b.id]) { many.set(id, (many.get(id) ?? 0) + 1); }
    }
    return n;
  }
  // One thing in the middle of each to go round, another thing in each room beside it.
  private static within(d: ArenaDraft, room: string, [x, y]: Point): void {
    const what = d.chance.pick(`within ${room}`, ['greatfire', 'pier', 'none', 'tomb', 'greatfire', 'idol', 'pier'] as const);
    const [a, b] = [Math.round(x), Math.round(y)];
    if (what === 'none') { return; }
    if (what === 'pier') { d.pierIn(room, ArenaDraft.round([x, y], [1.7, 1.7], 6, 0.5)); return; }
    d.thing(what as StructureThing, [a - 1, b - 1], { size: [2, 2], room });
  }
}

import { Chance, type Point, type Side, type Structure, type StructureMark, type StructureRoom, type StructureSpan,
  type StructureWay } from 'kyr-cartographer';
import { ArenaDraft } from './arena-draft';
import { GatehouseGoods } from './gatehouse-goods';
import { StructureTurned } from './structure-turned';

type Box = readonly [x: number, y: number, w: number, h: number];
type Line = readonly Point[];

// The castle's own gatehouse (OR-14183), which is a bridge: a broad road goes between two towers into a court, and over
// it, from the one tower to the other, goes a bridge of stone. On that is the room that the portcullis is wound up
// into, with a slot in its floor over the outer arch; and along its inner face the walk goes that is about all the
// court, on a wall as thick as the walk is broad. There is a cellar under the one side. Whoever goes from the king's
// hall to the city goes under the bridge. It is laid out from a key; and is told with its cellar on the right hand, and
// turned over where it is on the left.
export class Gatehouse {
  // The line down the middle of the road; where the court begins; half the road; how broad the walk round the court
  // is; how thick a wall is between two rooms; and how far the court's own goes out to that of a range that stands
  // against it.
  private static readonly is = { middle: 36, top: 9, road: 4, walk: 3.6, wall: 1.4, out: 0.6 } as const;
  // How high a wall is that is looked over, and how high each floor of it lies.
  private static readonly parapet = 0.7;
  private static readonly high = [{ floor: -1, up: -2 }, { floor: 0, up: 0 }, { floor: 1, up: 2 }] as const;
  private readonly rooms: StructureRoom[] = [];
  private readonly ways: StructureWay[] = [];
  private readonly spans: StructureSpan[] = [];
  private readonly marks: StructureMark[] = [];
  private readonly court: Box;
  // How far a tower reaches from its middle, and with how many corners; and how far down its middle is.
  private readonly tower: { r: number; n: number; y: number; aside: number };
  // The two ranges, each of two rooms one before the other: how broad, and where the one ends.
  private readonly range: { wide: number; parts: readonly (readonly [y: number, h: number])[] };
  private readonly size: Point;
  private constructor(private readonly c: Chance) {
    const { middle, top, road, wall } = Gatehouse.is, wide = 2 * c.whole('wide', 17, 20), deep = c.whole('deep', 21, 25);
    this.court = [middle - wide / 2, top, wide, deep];
    const r = 5.5 + c.whole('tower', 0, 2) / 2;
    this.tower = { r, n: c.pick('corners', [40, 8]), y: top + deep + wall + r, aside: road + wall + r };
    const first = Math.round(deep * (0.42 + 0.12 * c.of('parts')));
    this.range = { wide: c.whole('range', 8, 10),
      parts: [[top + 2, first - 1], [top + 2 + first + 0.4, deep - first - 2.4]] };
    this.size = [2 * middle, Math.ceil(this.tower.y + r + 12)];
    this.ground(); this.over(); this.under();
  }
  static record(key: string): Structure {
    const c = new Chance(`gatehouse ${key}`), at = new Gatehouse(c), { rooms, ways, spans, size, tower, court } = at;
    const from = tower.y + tower.r - 1, road = ArenaDraft.box(this.is.middle - 3.4, from, 6.8, size[1] - from);
    const told: Structure = { id: 'gatehouse', kind: 'gatehouse', principle: 'a bridge over the way in', land: 'forest',
      theme: 'dusk', made: 'built', size, wall: 1.6, thick: 0.8, foot: 1.2, storeys: this.high, rooms, ways,
      marks: [{ at: road, lies: 'earth', tone: 1 }, ...at.marks], spans,
      fixtures: GatehouseGoods.of({ ...this.is, court, tower, side: at.side.bind(at) }) };
    return c.of('turned') < 0.5 ? StructureTurned.of(told) : told;
  }
  private static named(id: string): { id: string; name: string } { return { id, name: `the ${id.replaceAll('_', ' ')}` }; }
  private room([floor, id]: readonly [number, string], was: StructureRoom['was'], outline: Line,
    more: Partial<StructureRoom> = {}): void {
    this.rooms.push({ ...Gatehouse.named(id), was, outline, ...floor && { floor }, ...more });
  }
  // Out of the building, where it goes to no other room: and that is barred, but for the road's own.
  private way(id: string, [a, b]: readonly [string, string?], kind: StructureWay['kind'], at: Box): void {
    this.ways.push({ ...Gatehouse.named(id), a, ...b && { b }, kind, mouth: [ArenaDraft.box(...at)],
      ...!b && kind === 'gate' && { state: 'barred' } });
  }
  // A stair in the floor of the upper room, and at the same place in the lower.
  private stair(id: string, [upper, lower]: readonly [string, string], at: Box, down: Side): void {
    const mouth = ArenaDraft.box(...at);
    this.ways.push({ ...Gatehouse.named(id), a: upper, b: lower, kind: 'steps', mouth: [mouth, mouth], down });
  }
  // A tower's own line; and how far across it is from its middle on a row so far off that.
  private about(hand: -1 | 1, less = 0): Point[] {
    const { r, n, y, aside } = this.tower;
    return ArenaDraft.round([Gatehouse.is.middle + hand * aside, y], [r - less, r - less], n, n === 8 ? 0.5 : 0);
  }
  private half(off: number): number {
    const line = this.about(1).map(([x, y]): Point => [x - Gatehouse.is.middle - this.tower.aside, y - this.tower.y]);
    return line.reduce((far, [x, y], i) => {
      const [a, b] = line[(i + 1) % line.length]!;
      return y <= off !== b <= off ? Math.max(far, Math.abs(x + (a - x) * (off - y) / (b - y))) : far;
    }, 0);
  }
  private side(hand: -1 | 1, part: 0 | 1): Box {
    const [x, , w] = this.court, { wide, parts } = this.range, [y, h] = parts[part]!;
    return [hand < 0 ? x - Gatehouse.is.wall - wide : x + w + Gatehouse.is.wall, y, wide, h];
  }
  // What is on the ground: the road, the way under the bridge, the court, a room in each tower and two in each range.
  private ground(): void {
    const { middle: m, road, wall } = Gatehouse.is, [x, y, w, h] = this.court, { r, y: at, aside } = this.tower;
    const [s, foot] = [at - r, this.size[1]];
    this.room([0, 'court'], 'plain', ArenaDraft.box(x, y, w, h), { finish: 'setts', sky: true, piers: this.thick() });
    this.room([0, 'gateway'], 'plain', ArenaDraft.box(m - road, s, 2 * road, 2 * r), { finish: 'setts' });
    this.room([0, 'road'], 'plain', ArenaDraft.box(m - road, at + r + 1, 2 * road, foot - at - r - 3),
      { sky: true, wall: 0 });
    // The king's road goes on through it all, paved as it is above.
    this.marks.push({ at: ArenaDraft.box(m - 3, y, 6, at + r - y), lies: 'slabs' });
    for (const side of [-1, 1]) {
      this.marks.push({ at: [[m + side * 2, y], [m + side * 2, at + r - 1]], lies: 'inlay', tone: 1, line: true, wide: 0.4,
        through: 0.3 });
    }
    this.way('inner_mouth', ['court', 'gateway'], 'passage', [m - road, s - wall - 0.5, 2 * road, wall + 1]);
    this.way('great_gate', ['gateway', 'road'], 'passage', [m - road, at + r - 0.5, 2 * road, 2]);
    this.way('road_to_the_city', ['road'], 'gate', [m - road, foot - 2.5, 2 * road, 2.5]);
    this.way('way_to_the_hall', ['court'], 'passage', [m - 3, y - 2.2, 6, 2.7]);
    for (const [hand, id, was, door] of [[-1, 'guard_room', 'guard', 'guard_door'],
      [1, 'porters_lodge', 'cell', 'porters_door']] as const) {
      this.room([0, id], was, this.about(hand));
      this.way(door, ['gateway', id], 'door',
        [hand < 0 ? m - road - wall - 0.6 : m + road - 0.5, at - 0.6, wall + 1.1, 1.2]);
    }
    for (const [hand, part, id, was] of [[-1, 0, 'stable', 'store'], [-1, 1, 'kitchen', 'hearth'], [1, 0, 'store', 'store'],
      [1, 1, 'guards_hall', 'hall']] as const) {
      this.room([0, id], was, ArenaDraft.box(...this.side(hand, part)), part || hand > 0 ? {} : { finish: 'rough' });
      this.beside('court', [hand, part], id);
    }
    this.stair('court_stair', ['wall_walk', 'court'], [m + 5.7, y + 0.7, 5, 1.6], 0);
    const [sx, sy, sw] = this.side(1, 0), tx = m + aside;
    this.stair('tower_stair', ['captains_room', 'guard_room'], [m - aside - 2, at + 1.2, 4, 1.5], 0);
    this.stair('cellar_stair', ['store', 'undercroft'], [sx + sw - 1.9, sy + 2, 1.5, 4], 1);
    this.stair('lock_up_stair', ['porters_lodge', 'lock_up'], [tx - 1.8, at - 0.4, 3.6, 1.5], 0);
  }
  // The wall about the court, with every gap there is in it: the way in, and the way to the hall with the arch that
  // carries the walk over it; a door into each room of the ranges; and a place for the stair.
  private thick(): Point[][] {
    const { middle: m, road, walk, out } = Gatehouse.is, [x, y, w, h] = this.court, u = x + w - walk, v = y + h - walk;
    const doors = ([0, 1] as const).map(part => this.row(part) + 0.5), half = 0.9;
    this.spans.push({ from: [m - 3, y + walk / 2], to: [m + 3, y + walk / 2], wide: walk, foot: 1, rise: 0.8, over: 0.5,
      parapet: Gatehouse.parapet, ends: 0.9 });
    const down = [y, ...doors.flatMap(at => [at - half, at + half]), y + h], stair = [m + 5.1, m + 12.6] as const;
    const sides = [0, 2, 4].flatMap(i => [x - out, u].map(px =>
      ArenaDraft.box(px, down[i]!, walk + out, down[i + 1]! - down[i]!)));
    const [a, b] = [x + walk, x + w - walk];
    return [...sides, ArenaDraft.box(a, y, m - 3 - a, walk), ArenaDraft.box(m + 3, y, stair[0] - m - 3, walk),
      ...b > stair[1] ? [ArenaDraft.box(stair[1], y, b - stair[1], walk)] : [],
      ArenaDraft.box(a, v, m - road - a, walk), ArenaDraft.box(m + road, v, b - m - road, walk)];
  }
  // The row that the door of each room of a range is on, which is clear of the wall at the foot of the court.
  private row(part: 0 | 1): number {
    const [at, deep] = this.range.parts[part]!, [, y, , h] = this.court;
    return Math.min(Math.round(at + deep / 2), Math.floor(y + h - Gatehouse.is.walk) - 2);
  }
  // A door from the court, or from the walk over it, into a range.
  private beside(from: string, [hand, part]: readonly [-1 | 1, 0 | 1], to: string): void {
    const [x, , w] = this.court, { wall } = Gatehouse.is;
    this.way(`${to}_door`, [from, to], 'door',
      [hand < 0 ? x - wall - 0.5 : x + w - 0.5, this.row(part) - 0.1, wall + 1, 1.2]);
  }
  // What is over that: the walk, the bridge, and a room over every room.
  private over(): void {
    const { is: { middle: m, road, wall, walk }, parapet } = Gatehouse, [x, y, w, h] = this.court;
    const { r, y: at, aside } = this.tower, open = { sky: true, wall: parapet } as const;
    const boards = { finish: 'boards' } as const;
    this.room([1, 'wall_walk'], 'gallery', ArenaDraft.box(x, y, w, h), { ...open,
      hole: ArenaDraft.box(x + walk, y + walk, w - 2 * walk, h - 2 * walk) });
    for (const [hand, id, was] of [[-1, 'captains_room', 'leader'], [1, 'barracks', 'cell']] as const) {
      this.room([1, id], was, this.about(hand), boards);
      this.way(`${id}_arch`, ['wall_walk', id], 'arch', [m + hand * aside - 0.9, y + h - 0.5, 1.8, wall + 1.5]);
      this.way(hand < 0 ? 'west_wall' : 'east_wall', [id], 'gate',
        [m + hand * (aside + r + 0.6) - 1.1, at - 0.8, 2.2, 1.6]);
    }
    // The bridge: a room from tower to tower over the whole depth of the gateway, its front wall a little out over the
    // arch, and under that wall a slot in its floor that the portcullis is drawn up by.
    const top = y + h + wall, front = at + r - 1.1, span = [front + 0.1, y + h - walk] as const;
    this.room([1, 'winch_room'], 'work', ArenaDraft.box(m - road, top, 2 * road, front - top), boards);
    this.marks.push({ at: ArenaDraft.box(m - road + 0.3, front - 0.85, 2 * road - 0.6, 0.6), lies: 'inlay', tone: 1, floor: 1 },
      { at: ArenaDraft.box(m - road + 0.4, front - 0.75, 2 * road - 0.8, 0.4), lies: 'bed', floor: 1 });
    this.way('winch_door', ['wall_walk', 'winch_room'], 'door', [m - 0.6, y + h - 0.5, 1.2, wall + 1]);
    for (const [hand, to] of [[-1, 'captains_room'], [1, 'barracks']] as const) {
      this.way(`${to}_door`, ['winch_room', to], 'door',
        [hand < 0 ? m - road - wall - 0.6 : m + road - 0.5, at - 0.6, wall + 1.1, 1.2]);
    }
    const mid = (span[0] + span[1]) / 2;
    this.spans.push({ from: [m - road, mid], to: [m + road, mid], wide: span[0] - span[1], foot: 1.2, rise: 1,
      over: 0.45, parapet, ends: 0.9, lit: true, grate: 1.3,
      roof: { from: [m - road - 0.7, y + h + 0.5], to: [m + road + 0.7, front], high: 1.1 } });
    for (const [hand, part, id, was] of [[-1, 0, 'hay_loft', 'store'], [-1, 1, 'lodging', 'cell'], [1, 0, 'chapel', 'chapel'],
      [1, 1, 'armoury', 'guard']] as const) {
      this.room([1, id], was, ArenaDraft.box(...this.side(hand, part)), id === 'chapel' ? { finish: 'fair' } : boards);
      this.beside('wall_walk', [hand, part], id);
    }
  }
  // The cellar: an undercroft beneath the store, the cistern that the court's rain goes to, and a lock-up.
  private under(): void {
    const { middle: m } = Gatehouse.is, [sx, sy, sw, sh] = this.side(1, 0), { r, y: at, aside } = this.tower;
    const left = Math.min(sx - 4, m + aside + 0.8), row = Math.round(sy + sh / 2), px = [left + 3, left + 7.5];
    this.room([-1, 'undercroft'], 'store', ArenaDraft.box(left, sy, sx + sw - left, sh),
      { piers: px.map(x => ArenaDraft.box(x, row - 0.5, 1, 1)) });
    this.room([-1, 'cistern'], 'pool', ArenaDraft.round([m, row], [4.5, 4.5], 40));
    this.marks.push({ at: ArenaDraft.bed([m, row], 6), lies: 'bed', through: 0.04, floor: -1 });
    this.way('cistern_way', ['undercroft', 'cistern'], 'passage', [m + 4, row - 0.8, left - m - 3.5, 1.6]);
    this.room([-1, 'lock_up'], 'cell', this.about(1, 1));
    this.way('lock_up_gate', ['undercroft', 'lock_up'], 'gate',
      [m + aside + 1.6, sy + sh - 0.5, 1.4, at - r + 1 - sy - sh + 1.6]);
  }
}

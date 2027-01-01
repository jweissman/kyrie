import type { Box, Point, Side } from 'kyr-cartographer';
import { ArenaDraft } from './arena-draft';
import type { ArenaWing } from './arena-wings';

// The library behind the hall's east wall (OR-14143): a low gallery to a warm room of bays, with a round room at its
// end and the stacks to the south of it; and past those, down a step and set askew, the library that was there before
// there was a castle, whose own door comes out into the hall again.
export class KingsLibrary {
  private static readonly size: Point = [66, 82];
  // The line that one walks from the hall to the round room, and that from there down through the stacks.
  private static readonly row = 20;
  private static readonly down = 32;
  private static readonly round: Point = [53, 20];
  private static readonly old: Point = [25, 67];
  // How far the old room is turned from the rest, as a part of a whole turn.
  private static readonly turned = -0.022;
  // mouth: the middle of the hall's east wall where the way to it is, told in the hall's frame.
  static east([x, y]: Point, room: string): ArenaWing {
    const { box } = ArenaDraft, d = new ArenaDraft('library', this.size), { row, down, round } = this, west = 16.6;
    d.room('gallery', box(2, row - 2, 13, 4), { was: 'gallery' });
    d.room('reading_room', box(17, 9, 26, 22), { was: 'books', finish: 'boards' });
    d.room('round_room', ArenaDraft.round(round, [6.5, 6.5], 48), { was: 'books', finish: 'boards' });
    d.room('stacks', box(22, 35, 20, 14), { was: 'books', finish: 'boards' });
    // Its west wall alone is square with the hall, as its door goes through that.
    const [, b, c] = this.askew([17, 10]) as [Point, Point, Point, Point];
    d.room('old_library', [[west, 63.3], b, c, [west, 73.2]],
      { was: 'books', finish: 'rough', piers: [-3.6, 3.6].map(off => this.askew([1.8, 1.8], [off, 0])) });
    d.way('reading_arch', ['gallery', 'reading_room'], box(14.5, row - 1.5, 3, 3));
    d.way('round_arch', ['reading_room', 'round_room'], box(42.5, row - 1.5, 5, 3));
    d.way('stacks_arch', ['reading_room', 'stacks'], box(down - 1.5, 30.5, 3, 5));
    d.way('old_way', ['stacks', 'old_library'], box(down - 0.9, 48.5, 1.8, 13));
    d.gate([west, 68], 2, { wide: 1.8, deep: 0.6, id: 'old_door', room: 'old_library' });
    this.reading(d); this.rotunda(d); this.stacks(d); this.oldest(d);
    const part = d.done({ kind: 'kings-library', of: 'hall-of-the-tree', name: 'The library', start: [4, row],
      asks: 'Bays on either hand and one line between: whoever reads here has their back to the wall.' },
    { theme: 'dusk', land: 'under', wall: 1.9, thick: 0.6 });
    return { part, at: [x + 2, y - row], ways: [{ id: 'library_way', name: 'the way to the library', a: room,
      b: 'gallery', kind: 'passage', mouth: [box(x - 0.8, y - 1.5, 5.3, 3)] }] };
  }
  private static askew([w, h]: Point, [dx, dy]: Point = [0, 0]): Point[] {
    const [cos, sin] = [Math.cos(this.turned * 2 * Math.PI), Math.sin(this.turned * 2 * Math.PI)], [x, y] = this.old;
    return ArenaDraft.box(dx - w / 2, dy - h / 2, w, h).map(([a, b]): Point =>
      ArenaDraft.near([x + a! * cos - b! * sin, y + a! * sin + b! * cos]));
  }
  // Two bays down either side, with a fire between those of the north; and a long table on either hand of the carpet.
  private static reading(d: ArenaDraft): void {
    const { row } = this, { box } = ArenaDraft, there = { room: 'reading_room' } as const;
    // The boards go on through each arch, and the carpet from the hall to the last of them.
    d.mark(box(43, row - 1.5, 3.8, 3), { lies: 'planks' }).mark(box(this.down - 1.5, 31, 3, 4), { lies: 'planks' });
    d.mark(box(0, row - 1.5, 2, 3), { lies: 'slabs' }).mark(box(2, row - 2, 13, 4), { lies: 'slabs' });
    d.mark(box(15, row - 1.5, 2, 3), { lies: 'slabs' }).mark(box(-2, row - 0.8, 45, 1.6), { lies: 'carpet', tone: 0 });
    for (const x of [20, 25, 34, 39]) {
      for (const y of [10, 27]) { d.thing('shelf', [x, y], { ...there, size: [1, 4], facing: 0 }); }
    }
    for (const x of [21, 35]) {
      d.thing('shelf', [x, 9], { ...there, size: [4, 1] });
    }
    // Each table is in use for one thing. The writer's one stool is pushed back and a little aside; the board
    // has a stool on either hand of it.
    for (const [x, y, laid, stools] of [[20, 16, 'letter', [[2.9, 2.4]]], [34, 16, 'volumes', [[1, 2], [3, 2]]],
      [20, 22, 'game', [[2, -1], [2, 2]]], [34, 22, 'chart', [[1, -1], [3, -1]]]] as const) {
      d.thing('table', [x, y], { ...there, size: [5, 2], laid });
      for (const [a, b] of stools) { d.thing('stool', [x + a, y + b], there); }
    }
    d.thing('hearth', [28.5, 9], { ...there, size: [3, 1] }).thing('sofa', [28.5, 13], { ...there, size: [3, 1], facing: 3 });
    for (const y of [9, 30]) { for (const x of [17, 42]) { d.thing('lantern', [x, y], there); } }
    // Somebody has read late: a light at the near end of every table.
    for (const x of [26, 33]) { for (const y of [16.5, 22.5]) { d.thing('lantern', [x - 0.2, y], there); } }
    for (const x of [5, 11]) { d.thing('lantern', [x, row - 2], { room: 'gallery' }); }
    d.thing('bench', [7, row - 2], { room: 'gallery', size: [3, 1] });
  }
  // Books the whole way round, and the heavens in the middle.
  private static rotunda(d: ArenaDraft): void {
    const [x, y] = this.round, there = { room: 'round_room' } as const;
    d.rings([x, y], 0.3, [[3.4, 0.4, 1], [2.5, 0.15, 2]]);
    const shelves: readonly (readonly [Box, Side])[] = [[[x - 2, y - 5.8, 4, 1], 1],
      [[x - 2, y + 4.8, 4, 1], 3], [[x + 4.8, y - 2, 1, 4], 2]];
    for (const [[a, b, w, h], facing] of shelves) { d.thing('shelf', [a, b], { ...there, size: [w, h], facing }); }
    for (const b of [-4.6, 3.6]) {
      d.thing('scrollrack', [x + 3.4, y + b], there).thing('lantern', [x - 4.4, y + b], there);
    }
    d.thing('orrery', [x - 1, y - 1], { ...there, size: [2, 2] });
  }
  // Rows close together, with one way down the middle of them and one narrow lantern.
  private static stacks(d: ArenaDraft): void {
    const there = { room: 'stacks' } as const;
    for (const y of [37, 40, 43, 46]) {
      for (const x of [23, 34]) { d.thing('shelf', [x, y], { ...there, size: [7, 1] }); }
    }
    d.thing('lantern', [22, 35], there);
  }
  // Older than the hall, and lower: what was written before there was anybody to shelve it.
  private static oldest(d: ArenaDraft): void {
    const { down, old: [x, y] } = this, there = { room: 'old_library' } as const;
    d.mark(ArenaDraft.box(down - 1, 49, 2, 9), { lies: 'slabs' }).mark(ArenaDraft.box(down - 1, 58, 2, 2), { lies: 'steps', tone: 3 });
    d.thing('table', [x - 2, y - 1], { ...there, size: [4, 2] });
    for (const off of [-2.5, 2]) { d.thing('candles', [x + off, y + 1.2], there); }
    d.thing('tomb', [x + 4.5, y + 2], { ...there, size: [2, 1] }).thing('lectern', [x - 6.5, y - 1.5], there);
    for (const off of [-6, -3, 0]) { d.thing('scrollrack', [x + off, y - 4.3 - off * 0.14], there); }
    // Lights stood among them, to read a label by; the rest of the room has only the table's.
    for (const off of [-4.5, -1.5]) { d.thing('lantern', [x + off, y - 4.3 - off * 0.14], there); }
    d.thing('urn', [x + 6, y - 2.6], there);
  }
}

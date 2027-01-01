import type { Point } from 'kyr-cartographer';
import { ArenaDraft } from './arena-draft';
import type { ArenaWing } from './arena-wings';

// The kitchens and stores under the hall's south wall (OR-14143), two steps lower than it: a broad warm kitchen with a
// fire that is never let out; the grain store and the scullery south of it, by which the hall's rats come and go; the
// larder, kept cold by a runnel of water; and the buttery, whose own door comes out in the hall again.
export class KingsKitchens {
  private static readonly size: Point = [60, 42];
  // The line of the way down from the hall.
  private static readonly down = 22;
  // mouth: where in the hall's south wall the way to it is, told in the hall's frame.
  static under([x, y]: Point, room: string): ArenaWing {
    const { box } = ArenaDraft, d = new ArenaDraft('kitchens', this.size), { down } = this;
    d.room('kitchen', box(8, 9, 26, 14), { was: 'kitchen', finish: 'tiles' });
    d.room('grain_store', box(8, 28, 13, 10), { was: 'store', finish: 'boards' });
    d.room('scullery', box(25, 27, 11, 9), { was: 'scullery', finish: 'setts' });
    d.room('larder', box(39, 19, 16, 9), { was: 'larder', finish: 'rough' });
    d.room('buttery', box(43, 9, 9, 6), { was: 'buttery', finish: 'lime' });
    // Each way is laid as the first of its rooms is, but that there are boards to the grain store's own door.
    d.mark(box(12, 23, 3, 5), { lies: 'planks' });
    d.way('grain_way', ['kitchen', 'grain_store'], box(12, 22.5, 3, 6));
    d.way('scullery_way', ['scullery', 'kitchen'], box(29, 22.5, 2, 5));
    d.way('drain_way', ['grain_store', 'scullery'], box(20.5, 32, 5, 2));
    d.way('larder_way', ['larder', 'kitchen'], box(33.5, 20, 6, 2));
    d.way('buttery_way', ['larder', 'buttery'], box(47, 14.5, 2, 5));
    d.gate([48, 9], 3, { wide: 1.8, deep: 0.6, id: 'buttery_door', room: 'buttery' });
    this.kitchen(d); this.grain(d); this.scullery(d); this.larder(d); this.buttery(d);
    const part = d.done({ kind: 'kings-kitchens', of: 'hall-of-the-tree', name: 'The kitchens', start: [down, 11],
      asks: 'One broad room with a fire, and small cold ones behind it: whoever is chased here has a way round.' },
    { theme: 'dusk', land: 'under', wall: 1.9, thick: 0.6 });
    return { part, at: [x - down, y], ways: [{ id: 'kitchens_way', name: 'the way to the kitchens', a: room,
      b: 'kitchen', kind: 'passage', mouth: [box(x - 1.5, y - 0.8, 3, 10.3)] }] };
  }
  // The fire on the one hand of the way in and the oven on the other; two long tables down the middle; and the well.
  private static kitchen(d: ArenaDraft): void {
    const { box } = ArenaDraft, { down } = this, there = { room: 'kitchen' } as const;
    d.mark(box(down - 1.5, 0, 3, 9), { lies: 'slabs' });
    d.mark(box(down - 1.5, 6, 3, 2), { lies: 'steps', tone: 3 });
    d.mark(box(11, 9, 8, 3), { lies: 'slabs' });
    d.thing('hearth', [12, 9], { ...there, size: [5, 1] }).thing('logs', [18, 9], { ...there, size: [1, 1] });
    d.thing('coldoven', [26, 9], { ...there, size: [2, 2] }).thing('kneadingboard', [29, 9], { ...there, size: [2, 1] });
    d.thing('sacks', [32, 9], there).thing('sacks', [33, 9], there);
    d.thing('worktable', [12, 15], { ...there, size: [6, 2], laid: 'loaves' });
    d.thing('worktable', [22, 15], { ...there, size: [6, 2], laid: 'roots' });
    for (const [x, y] of [[13, 14], [16, 17], [23, 17], [26, 14]] as const) { d.thing('stool', [x, y], there); }
    d.thing('dryingrack', [8, 12], { ...there, size: [1, 2], facing: 0 });
    d.thing('shelf', [8, 16], { ...there, size: [1, 3], facing: 0, laid: 'crocks' }).thing('well', [30, 18], { ...there, size: [2, 2] });
    d.thing('shelf', [33, 13], { ...there, size: [1, 3], facing: 2, laid: 'crocks' });
    d.thing('urn', [8, 21], there).thing('urn', [8, 22], there).thing('crate', [18, 22], there);
    d.thing('barrel', [25, 22], there).thing('barrel', [26, 22], there).thing('crate', [33, 18], there);
    for (const x of [20, 24]) { d.thing('lantern', [x - 0.5, 9], there); }
    d.thing('lantern', [20.5, 22], there);
  }
  // Sacks in two rows, the nearest the hole gnawed open; and a crate that a hand can push to it.
  private static grain(d: ArenaDraft): void {
    const there = { room: 'grain_store' } as const;
    d.thing('rathole', [18, 28], there).thing('spilt', [15, 30], { ...there, size: [2, 1] });
    for (const x of [8, 9, 10, 16]) { d.thing('sacks', [x, 28], there); }
    for (const x of [8, 9, 10, 11, 15, 16]) { d.thing('sacks', [x, 37], there); }
    d.thing('sacks', [20, 37], there);
    d.thing('crate', [18, 31], there).thing('barrel', [8, 32], there).thing('barrel', [8, 33], there);
    d.thing('millstone', [11, 32], { ...there, size: [2, 2] }).thing('lantern', [20, 28], there);
  }
  // Where the pots are washed, and what they were washed in runs out by the floor.
  private static scullery(d: ArenaDraft): void {
    const there = { room: 'scullery' } as const;
    for (const [lies, wide, through] of [['inlay', 0.66, 0.35], ['bed', 0.4, 0.1]] as const) {
      d.mark([[36, 30.5], [32.8, 30.5]], { lies, line: true, tone: 2, wide, through });
    }
    d.thing('drain', [31, 30], { ...there, size: [2, 1] });
    d.thing('trough', [26, 27], { ...there, size: [2, 1] }).thing('washstand', [33, 27], there);
    d.thing('shelf', [32, 35], { ...there, size: [3, 1], facing: 3, laid: 'crocks' });
    for (const [x, y] of [[25, 35], [26, 35], [25, 34]] as const) { d.thing('urn', [x, y], there); }
    d.thing('lantern', [35, 27], there).thing('barrel', [35, 33], there);
  }
  // No fire, and water down the one side of it, which goes out under the wall to the scullery's drain.
  private static larder(d: ArenaDraft): void {
    const there = { room: 'larder' } as const, { box } = ArenaDraft;
    // A runnel between two kerbs, from a dark mouth under the one wall to another under the other, with boards over it.
    d.mark(box(39, 25.75, 16, 1), { lies: 'water' });
    for (const y of [25.5, 26.75]) { d.mark(box(39, y, 16, 0.25), { lies: 'inlay', tone: 2, through: 0.3 }); }
    for (const [mouth, lintel] of [[39, 39.7], [54.3, 54.1]] as const) {
      d.mark(box(mouth, 25.75, 0.7, 1), { lies: 'bed' });
      d.mark(box(lintel, 25.5, 0.2, 1.5), { lies: 'inlay', tone: 2 });
    }
    d.mark(box(47, 25.25, 2, 2), { lies: 'planks' });
    d.thing('shelf', [41, 19], { ...there, size: [3, 1], laid: 'crocks' });
    d.thing('shelf', [51, 19], { ...there, size: [3, 1], laid: 'crocks' });
    for (const x of [44, 45, 46, 50, 51]) { d.thing('barrel', [x, 24], there); }
    for (const x of [41, 42]) { d.thing('urn', [x, 24], there); }
    d.thing('bench', [42, 22], { ...there, size: [3, 1] }).thing('crate', [54, 22], there).thing('crate', [54, 23], there);
    d.thing('lantern', [39, 19], there).thing('lantern', [54, 19], there);
  }
  // Casks on their trestles, and the cups.
  private static buttery(d: ArenaDraft): void {
    const there = { room: 'buttery' } as const;
    for (const x of [43, 44, 45]) { d.thing('barrel', [x, 9], there); }
    d.thing('barrel', [43, 10], there).thing('shelf', [51, 11], { ...there, size: [1, 3], facing: 2, laid: 'crocks' });
    d.thing('worktable', [43, 12], { ...there, size: [3, 2], laid: 'cups' }).thing('stool', [46, 12], there);
    d.thing('lantern', [51, 9], there);
  }
}

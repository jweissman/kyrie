import { TownCourts, courts } from '../../src/topology/city/town-courts';
import { Raised } from '../../packages/kyr-cartographer/src/relief/raised';
import { Studies } from './studies';
import { PlanRelief, type Brush, type Quarter, StructurePlan, type FloorPlan, type Glazing, type Hanging, type Motif,
  type Picture, type Structure, type PlanFixture, type StructureCut, type StructureLaid } from 'kyr-cartographer';
import { Pictures } from '../arenas/pictures';
import { Inventory, type Item } from './inventory';

// Render a tray at a time. Each tile keeps the floor, light and contact shadows of the game.
export class Plates {
  private static readonly side = 196;
  static room(record: Structure): string {
    const plan = StructurePlan.of(record);
    const top = Math.min(...plan.rooms.map(room => room.at[1]));
    const from = top - (plan.rooms.length > 1 ? 4 : 3);
    const left = Math.min(...plan.rooms.map(r => r.at[0]));
    const right = Math.max(...plan.rooms.map(r => r.at[0] + r.at[2]));
    const bottom = Math.max(...plan.rooms.map(r => r.at[1] + r.at[3]));
    const view = new PlanRelief(plan, 40, { part: [left - 1, from, right - left + 2, bottom - from + 1], close: true });
    return Pictures.png(view.picture(record.id)).toString('base64');
  }
  static of(items: readonly Item[]): string[] {
    const pictures = items.map(() => '');
    const rooms = [...Studies.arrangements(), ...(Object.keys(courts) as Quarter[]).map(id => TownCourts.record(id))];
    const trays = new Map<string, { cell: number; compact: boolean; ids: number[] }>();
    for (const [i, item] of items.entries()) {
      if (item.group === 'trace') {
        pictures[i] = this.trace(rooms, item.id);
        continue;
      }
      if (item.cycle === 'barges' || item.cycle === 'shopfronts' || item.kind === 'rathole') {
        pictures[i] = this.edge(item);
        continue;
      }
      if (item.group === 'window' || item.group === 'hanging') {
        pictures[i] = this.wall(item);
        continue;
      }
      const size = Math.max(item.size[0], item.size[1]);
      const cell = size > 3 ? 8 : size === 3 ? 5.6 : size === 2 ? 4 : 2.8;
      const compact = item.group === 'profession' || item.group === 'motif';
      const key = [cell, compact, this.ground(item)].join('/');
      if (!trays.has(key)) { trays.set(key, { cell, compact, ids: [] }); }
      trays.get(key)!.ids.push(i);
    }
    for (const { cell, compact, ids } of trays.values()) {
      const batch = compact ? 36 : 16;
      for (let n = 0; n < ids.length; n += batch) {
        const group = ids.slice(n, n + batch);
        const plate = this.draw(group.map(i => items[i]!), cell, compact);
        group.forEach((i, j) => { pictures[i] = plate[j]!; });
      }
    }
    return pictures;
  }
  // Keep the edge of the bench or the path in the frame so the mark has a scale.
  private static trace(rooms: Structure[], id: string): string {
    const record = rooms.find(s => s.marks.some(m => m.lies === id));
    if (!record) { throw new Error(`No example for ${id}`); }
    const plan = StructurePlan.of(record), mark = plan.shapes!.marks.find(m => m.lies === id)!;
    const x = mark.at.reduce((n, p) => n + p[0], 0) / 4, y = mark.at.reduce((n, p) => n + p[1], 0) / 4;
    const left = Math.floor(x - 2.5), top = Math.floor(y - 2.5), unit = 68;
    const view = new PlanRelief(plan, unit, { part: [left, top, 6, 6], close: true });
    return this.crop(view.picture(record.id), (x - 2.5 - left) * unit, (y - 2.5 - top) * unit, 5 * unit);
  }
  private static plan(w: number, h: number): FloorPlan {
    return StructurePlan.of({ id: 'one', kind: 'house', principle: 'one', land: 'under', theme: 'dusk',
      made: 'built', size: [w + 6, h + 6], ways: [], marks: [], fixtures: [], rooms: [
        { id: 'one', name: 'one', was: 'hall', finish: 'paving',
          outline: [[3, 3], [w + 3, 3], [w + 3, h + 3], [3, h + 3]] },
      ] });
  }
  private static edge(item: Item): string {
    const boat = item.cycle === 'barges', span = boat ? 8 : 4, side = 192;
    const plan = this.plan(10, 8), [x, y] = plan.rooms[0]!.at, unit = side / span;
    plan.fixtures = [this.fixture(item, x + 5, y + (boat ? 4.5 : 0.5))];
    if (boat) {
      plan.shapes = { ...plan.shapes!, marks: [{ lies: 'water', at: [
        [x, y], [x + 10, y], [x + 10, y + 8], [x, y + 8],
      ] }] };
    }
    const pic = new PlanRelief(plan, unit).picture('one');
    const top = boat ? y : y - (item.kind === 'rathole' ? 2 : 2.7);
    return this.crop(pic, (x + 5 - span / 2 - pic.box[0]) * unit, (top - pic.box[1]) * unit, side);
  }
  private static wall({ id, group, value }: Item): string {
    const plan = this.plan(6, 5), [x, y] = plan.rooms[0]!.at, unit = 42;
    const bay = { room: 'one', at: [x + 3, y] as const, side: 3 as const, wide: 2.22 };
    if (group === 'window') {
      plan.shapes!.windows = [{ ...bay, stained: true, glazing: id as Glazing }];
    } else {
      plan.shapes!.hangings = [{ ...bay, high: 1.6, cloth: value as Hanging }];
    }
    const pic = new PlanRelief(plan, unit).picture('one');
    return this.crop(pic, (x + 1 - pic.box[0]) * unit, (y - pic.box[1] - (group === 'window' ? 3.2 : 2.55)) * unit, unit * 4);
  }
  private static fixture({ kind, id, group, size: [w, h] }: Item, x: number, y: number): PlanFixture {
    const fixture: PlanFixture = { room: 'one', kind: kind ?? 'effigy', at: [x - w / 2, y - h / 2, w, h],
      facing: kind === 'kneeler' ? 3 : 1 };
    if (group === 'setting') { fixture.laid = id as StructureLaid; }
    else if (group === 'cut') { fixture.cut = id as StructureCut; }
    else if (group === 'motif') {
      fixture.prop = { name: id, parts: [{ draw: id as Motif, lift: 0.04, turn: 0, at: [0, 0, 1, 1] }] };
    } else if (group !== 'fixture') { fixture.prop = Inventory.book.patterns.of(id); }
    return fixture;
  }
  private static ground(item: Item): 'grass' | 'earth' | 'water' | 'stone' | 'ice' {
    if (item.group === 'motif') { return 'stone'; }
    if (item.kind === 'lily' || item.kind === 'koi') { return 'water'; }
    if (item.kind === 'iceform' || item.kind === 'serac') { return 'ice'; }
    if (item.cycle === 'landforms' || item.kind === 'pricklypear' || item.kind === 'logs') { return 'earth'; }
    if (item.cycle === 'wild plants' || item.kind === 'canopy' || item.subject === 'landscape'
      || ['skep', 'sundial', 'blossom', 'cypress', 'hedge', 'flowers', 'topiary', 'rosebower'].includes(item.id)) {
      return 'grass';
    }
    return 'stone';
  }
  private static draw(items: Item[], cell: number, compact: boolean): string[] {
    const unit = Math.round((compact ? 112 : this.side) / cell);
    const cols = Math.min(compact ? 6 : 4, items.length), rows = Math.ceil(items.length / cols);
    // Leave room above each row for a finial or the crown of a tree. Flat drawings and benches share a level.
    const gap = compact ? 0 : 2.5;
    const step = cell + gap, w = Math.ceil(cols * cell) + 4, h = Math.ceil(rows * step) + 5;
    const plan = this.plan(w, h), [x, y] = plan.rooms[0]!.at, lies = this.ground(items[0]!);
    if (lies !== 'stone') {
      plan.shapes = { ...plan.shapes!, marks: [{ lies, at: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]] }] };
    }
    plan.fixtures = items.map((item, i) => this.fixture(item,
      x + 2 + (i % cols + 0.5) * cell, y + 3 + (Math.floor(i / cols) + 0.5) * step));
    const view = new PlanRelief(plan, unit), pic = view.picture('one');
    return plan.fixtures.map(f => this.crop(pic, ...this.frame(view.things, f, cell, step)));
  }
  // Find the silhouette by the feet of its faces, so a tall piece belongs to its own row even above the next.
  static frame(on: Brush, { at: [x, y, w, h] }: PlanFixture, cell: number, step: number): [number, number, number] {
    const { from: { left, top, unit }, wide, paint, high, surfaces } = on;
    const cx = (x + w / 2 - left) * unit, cy = (y + h / 2 - top) * unit, half = cell * unit / 2;
    const lo = Math.ceil(cx - half), hi = Math.ceil(cx + half);
    let up = cy - h * unit / 2, down = cy + h * unit / 2;
    for (let j = Math.ceil(cy - step * unit / 2); j < cy + step * unit / 2; j++) {
      const row = surfaces?.get(j);
      if (row) {
        for (let k = 0; k < row.length; k += 6) {
          if (row[k]! >= lo && row[k]! < hi) {
            up = Math.min(up, row[k + 1]!); down = Math.max(down, row[k + 1]!);
          }
        }
      }
      for (let s = j * wide + lo; s < j * wide + hi; s++) {
        if (paint[4 * s + 3]! > 0.5) { up = Math.min(up, j - high[s]! * Raised.over); }
      }
    }
    const side = Math.ceil(Math.max(half * 1.6, (down - up) * 1.22));
    return [cx - side / 2, (up + down - side) / 2, side];
  }
  private static crop(pic: Picture, left: number, top: number, side: number): string {
    const rgba = new Uint8ClampedArray(side * side * 4);
    for (let j = 0; j < side; j++) {
      const start = ((Math.round(top) + j) * pic.wide + Math.round(left)) * 4;
      rgba.set(pic.rgba.subarray(start, start + side * 4), j * side * 4);
    }
    return Pictures.png({ wide: side, tall: side, rgba, box: pic.box }).toString('base64');
  }
}

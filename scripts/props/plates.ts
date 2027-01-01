import { TownCourts, courts } from '../../src/topology/city/town-courts';
import { Studies } from './studies';
import { PlanRelief, type Quarter, StructurePlan, type FloorPlan, type Glazing, type Hanging, type Motif, type Picture,
  type Structure, type PlanFixture, type StructureCut, type StructureLaid } from 'kyr-cartographer';
import { Pictures } from '../arenas/pictures';
import { Inventory, type Item } from './inventory';

// Render a tray at a time. Each tile keeps the floor, light and contact shadows of the game.
export class Plates {
  private static readonly side = 112;
  static room(record: Structure): string {
    const plan = StructurePlan.of(record), [x, y, w, h] = plan.rooms[0]!.at;
    const view = new PlanRelief(plan, 40, { part: [x - 1, y - 3, w + 2, h + 4], close: true });
    return Pictures.png(view.picture(record.id)).toString('base64');
  }
  static of(items: readonly Item[]): string[] {
    const pictures = items.map(() => '');
    const rooms = [...Studies.arrangements(), ...(Object.keys(courts) as Quarter[]).map(id => TownCourts.record(id))];
    const trays = new Map<number, number[]>();
    for (const [i, item] of items.entries()) {
      if (item.group === 'trace') {
        pictures[i] = this.trace(rooms, item.id);
        continue;
      }
      if (item.cycle === 'barges' || item.cycle === 'shopfronts') {
        pictures[i] = this.harbour(item);
        continue;
      }
      if (item.group === 'window' || item.group === 'hanging') {
        pictures[i] = this.wall(item);
        continue;
      }
      const size = Math.max(item.size[0], item.size[1]);
      const cell = size > 3 ? 8 : size === 3 ? 5.6 : size === 2 ? 4 : 2.8;
      if (!trays.has(cell)) { trays.set(cell, []); }
      trays.get(cell)!.push(i);
    }
    for (const [cell, ids] of trays) {
      for (let n = 0; n < ids.length; n += 36) {
        const group = ids.slice(n, n + 36);
        const plate = this.draw(group.map(i => items[i]!), cell);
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
  private static harbour(item: Item): string {
    const boat = item.cycle === 'barges', span = boat ? 8 : 4;
    const plan = this.plan(10, 8), [x, y] = plan.rooms[0]!.at, unit = this.side / span;
    plan.fixtures = [this.fixture(item, x + 5, y + (boat ? 4.5 : 0.5))];
    if (boat) {
      plan.shapes = { ...plan.shapes!, marks: [{ lies: 'water', at: [
        [x, y], [x + 10, y], [x + 10, y + 8], [x, y + 8],
      ] }] };
    }
    const pic = new PlanRelief(plan, unit).picture('one');
    const top = boat ? y : y - 2.7;
    return this.crop(pic, (x + 5 - span / 2 - pic.box[0]) * unit, (top - pic.box[1]) * unit, this.side);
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
    const fixture: PlanFixture = { room: 'one', kind: kind ?? 'effigy', at: [x - w / 2, y - h / 2, w, h], facing: 1 };
    if (group === 'setting') { fixture.laid = id as StructureLaid; }
    else if (group === 'cut') { fixture.cut = id as StructureCut; }
    else if (group === 'motif') {
      fixture.prop = { name: id, parts: [{ draw: id as Motif, lift: 0.04, turn: 0, at: [0, 0, 1, 1] }] };
    } else if (group !== 'fixture') { fixture.prop = Inventory.book.patterns.of(id); }
    return fixture;
  }
  private static draw(items: Item[], cell: number): string[] {
    const rows = Math.ceil(items.length / 6), side = this.side, unit = Math.round(side / cell);
    const plan = this.plan(Math.ceil(6 * cell) + 4, Math.ceil(rows * cell) + 5);
    const [x, y] = plan.rooms[0]!.at, left = x + 2, top = y + 3;
    plan.fixtures = items.map((item, i) => {
      const shift = item.group === 'motif' ? 0.15 : item.kind === 'gem' ? 0 : cell * 0.12;
      return this.fixture(item, left + (i % 6 + 0.5) * cell, top + (Math.floor(i / 6) + 0.5) * cell + shift);
    });
    const pic = new PlanRelief(plan, unit).picture('one');
    return items.map((_, i) => this.crop(pic, (left - pic.box[0]) * unit + (i % 6) * side,
      (top - pic.box[1]) * unit + Math.floor(i / 6) * side, side));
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

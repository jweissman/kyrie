import { describe, expect, it } from 'bun:test';
import { LooseThings, PlanChecks, PlanStops, PlanTurn, Reach, StructurePlan,
  type Box, type Point } from 'kyr-cartographer';
import { ArenaTellings } from '../scripts/arenas/arena-told';
import { BooksellersRow } from '../scripts/arenas/booksellers-row';
import { ArenaBook } from '../scripts/arenas/arena-book';
import { ArenaSheets } from '../src/topology/arenas/arena-sheets';
import { ArenaSpace } from '../src/topology/arenas/arena-space';
import { HallOfTheTree } from '../src/topology/arenas/hall-of-the-tree';
import { ArenaPerson } from '../web/arenas/arena-person';
import { ArenaPlay } from '../web/arenas/arena-play';
import type { Arena } from '../web/arenas/arena-types';

// The first wing of the castle (DR-686, OR-14143), on one ground with the hall: nothing of it is painted here.
describe('the library behind the hall', () => {
  const laid = ArenaBook.all.laid('hall-of-the-tree', 'one'), { plan, spawns } = laid, [ox, oy] = plan.from;
  const grid = PlanStops.of(LooseThings.apart(plan).floor);
  const rooms = ['reading_room', 'round_room', 'stacks', 'old_library'];
  const throne: Point = [ox + 148, oy + 9];
  // Whether somebody so broad comes to stand within a pace of a thing, from before the throne.
  const beside = (across: number): (at: Box) => boolean => {
    const reach = new Reach(grid, across), far = reach.from(throne);
    return ([x, y, w, h]) => {
      const about: Point[] = [[x - 0.8, y + h / 2], [x + w + 0.8, y + h / 2],
        [x + w / 2, y + h + 0.8], [x + w / 2, y - 0.8]];
      return about.some(at => far[reach.point(at)]! > 0);
    };
  };
  const shelves = plan.fixtures.filter(f => f.kind === 'shelf' && rooms.includes(f.room ?? ''));
  it('is walked to from the throne, every shelf of it, with no page between', () => {
    const by = beside(1);
    expect(shelves.length).toBeGreaterThan(15);
    expect(shelves.filter(f => !by(f.at)).map(f => [f.room, f.at])).toEqual([]);
    expect(plan.fixtures.filter(f => f.room === 'old_library' && !by(f.at)).map(f => f.kind)).toEqual([]);
  });
  it('lets a body of two in among its shelves, and not down to the oldest of it', () => {
    const by = beside(2), old = plan.fixtures.find(f => f.room === 'old_library' && f.kind === 'table')!;
    expect(['reading_room', 'round_room', 'stacks'].map(r => shelves.some(f => f.room === r && by(f.at)))).toEqual([true, true, true]);
    expect(by(old.at)).toBe(false);
  });
  it('has books on every shelf, told by their spines', () => {
    const { held } = ArenaTellings.of(ArenaSheets.sheet(laid));
    const told = Object.entries(held).filter(([name]) => rooms.some(r => name.startsWith(`${r}/shelf`)));
    expect([told.length, told.filter(([, h]) => !h.books?.length)]).toEqual([shelves.length, []]);
  });
  it('is gone through by naming a far place alone, round its bookcases and tables', () => {
    const play = new ArenaPlay(ArenaTellings.of(ArenaSheets.sheet(laid)) as unknown as Arena, new ArenaPerson());
    const places = [[30, 20], [50, 20], [32, 42], [25, 69.6], [32, 42], [23, 11.2]].map(([x, y]): Point =>
      [ox + 286 + x!, oy + 6 + y!]);
    play.walk.at = [places[0]![0], places[0]![1]];
    for (const to of places.slice(1)) {
      play.to(to);
      for (let n = 0; n < 400 && play.walk.moving; n++) { play.tick(); }
      expect(Math.hypot(play.walk.at[0] - to[0], play.walk.at[1] - to[1])).toBeLessThan(0.5);
    }
  });
  it('comes out into the hall again by the old library\'s own door, by which nobody comes in', () => {
    const [out, hall] = ['old_door', 'gate_20'].map(id => spawns.find(s => s.id === id)!);
    expect([out!.to, hall!.to, hall!.shut]).toEqual([{ arena: 'hall-of-the-tree', way: 'gate_20' }, undefined, 'barred']);
  });
  it('moves nothing of the hall that it is built on to', () => {
    const alone = ArenaSheets.plan(HallOfTheTree.alone('one', ArenaBook.props)).rooms.find(r => r.id === 'hall')!;
    const here = plan.rooms.find(r => r.id === 'hall')!;
    for (const [i, [x, y]] of here.outline.entries()) {
      const [a, b] = alone.outline[i]!;
      expect(Math.hypot(x - ox - a, y - oy - b)).toBeLessThan(0.001);
    }
  });
});

describe('the bookseller and the binder', () => {
  it('takes the garden through the shop or the bindery without moving the street', () => {
    for (const door of ['customers', 'staff'] as const) {
      const { record, start } = BooksellersRow.of(door).done();
      expect(record.ways.find(w => w.id === 'gate')!.a).toBe(door === 'staff' ? 'bindery' : 'shop');
      expect(record.rooms.map(r => r.id)).toEqual(['walk', 'shop', 'bindery', 'court']);
      expect(start).toEqual([6, 24]);
      let plan = StructurePlan.of(record);
      // Walk from the street to the counter, the press and the paving beside the pear tree.
      let stops: Point[] = [start, [6, 15], [6, 5], [15, door === 'staff' ? 5 : 15]];
      for (let i = 0; i < 4; i++) {
        expect(PlanChecks.wrong(plan)).toEqual([]);
        const reach = new Reach(PlanStops.of(plan), 1), from = reach.from(stops[0]!);
        expect(stops.map(p => from[reach.point(p)]! >= 0)).toEqual([true, true, true, true]);
        stops = stops.map(([x, y]) => [plan.height - y, x]);
        plan = PlanTurn.of(plan);
      }
    }
  });
  it('can use a free door on the added rooms once and leaves the original pattern reusable', () => {
    const street = BooksellersRow.street(), shop = BooksellersRow.shop(), garden = BooksellersRow.court();
    const way = { id: 'sale', name: 'the shop door', gap: 2 };
    const group = street.join('shopfront', shop, 'front', way);
    expect(() => group.join('shopfront', shop, 'front', way)).toThrow('No open door');
    expect(() => street.join('shopfront', shop, 'rear', way)).toThrow('face each other');
    const path = { id: 'gate', name: 'the garden gate', gap: 4 };
    const next = group.join('customers', garden, 'garden', path).done();
    expect(next.record.rooms).toHaveLength(3);
    const restood = ArenaSpace.of(group.done(), {
      side: { room: 'shop', at: [11, 5], side: 0, wide: 2, seat: 0.5 }
    });
    expect(restood.join('side', garden, 'garden', path).done()).toEqual(next);
    expect(group.done().record.rooms).toHaveLength(2);
    expect(street.done().record.rooms).toHaveLength(1);
  });
});

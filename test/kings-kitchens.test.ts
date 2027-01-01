import { describe, expect, it } from 'bun:test';
import { LooseThings, PlanStops, Reach, type Point } from 'kyr-cartographer';
import { ArenaBook } from '../scripts/arenas/arena-book';
import { ArenaTellings } from '../scripts/arenas/arena-told';
import { ArenaSheets } from '../src/topology/arenas/arena-sheets';
import { ArenaPerson } from '../web/arenas/arena-person';
import { ArenaPlay } from '../web/arenas/arena-play';
import type { Arena, Standing } from '../web/arenas/arena-types';
import { ArenaUses, type Use } from '../web/arenas/arena-uses';

// The kitchens under the hall (OR-14143), on one ground with it: nothing of them is painted here.
const laid = ArenaBook.all.laid('hall-of-the-tree', 'one'), { plan, spawns } = laid, [ox, oy] = plan.from;
const rooms = ['kitchen', 'grain_store', 'scullery', 'larder', 'buttery'];

class Kitchens {
  static readonly hall = ArenaTellings.of(ArenaSheets.sheet(laid)) as unknown as Arena;
  readonly person = new ArenaPerson();
  readonly play = new ArenaPlay(Kitchens.hall, this.person);
  // A place by the wing's own squares.
  static at([x, y]: Point): Point { return [ox + x, oy + 88 + y]; }
  static thing(kind: string, room: string): Standing {
    return this.hall.pointed!.find(p => p.kind === kind && p.room === room)!;
  }
  use(kind: string, room = 'kitchen'): Use {
    return ArenaUses.of(Kitchens.thing(kind, room), Kitchens.hall, { arenas: [Kitchens.hall], person: this.person,
      stops: at => this.play.loose.against(at)?.name })!;
  }
  does(kind: string): void {
    const { act } = this.use(kind);
    expect([kind, act?.does]).toEqual([kind, 'errand']);
    if (act?.does === 'errand') { this.person.does(act.errand); }
  }
}

describe('the kitchens under the hall', () => {
  it('are walked to from the throne, and everything in them, by two ways round', () => {
    const grid = PlanStops.of(LooseThings.apart(plan).floor), reach = new Reach(grid, 1);
    const far = reach.from([ox + 148, oy + 9]), all = plan.fixtures.filter(f => rooms.includes(f.room ?? ''));
    expect(new Set(all.map(f => f.room)).size).toBe(rooms.length);
    const lost = all.filter(({ at: [x, y, w, h] }) => !([[x - 0.8, y + h / 2], [x + w + 0.8, y + h / 2],
      [x + w / 2, y + h + 0.8], [x + w / 2, y - 0.8]] as const).some(at => far[reach.point(at)]! > 0));
    expect(lost.map(f => [f.room, f.kind, f.at])).toEqual([]);
    expect(spawns.find(s => s.id === 'buttery_door')!.to).toEqual({ arena: 'hall-of-the-tree', way: 'gate_3' });
    expect(spawns.find(s => s.id === 'gate_3')).toMatchObject({ shut: 'barred' });
  });
  it('have an oven that is lit by hand from the fire that never goes out, and the light lives nowhere else', () => {
    const k = new Kitchens();
    k.play.walk.set(Kitchens.at([20, 12]));
    expect(k.use('coldoven').act).toBeUndefined();
    k.does('hearth');
    k.play.walk.set(Kitchens.at([13.5, 31]));
    k.play.tick();
    expect(k.person.flame).toBeUndefined();
    k.play.walk.set(Kitchens.at([20, 12]));
    k.does('hearth');
    k.play.tick();
    k.does('coldoven');
    expect([k.person.gave('kitchen_light'), k.person.flame]).toEqual([true, undefined]);
    expect(k.use('coldoven').lines.join(' ')).toContain('bread');
  });
  it('have a hole that the rats come by, which is stopped by a crate shoved up to it, and says so', () => {
    const k = new Kitchens(), open = k.use('rathole', 'grain_store').lines;
    const crate = (): readonly number[] => k.play.thing(Kitchens.thing('crate', 'grain_store').name)!.at;
    const from = crate()[1]!;
    k.play.walk.set(Kitchens.at([18.5, 33.4]));
    k.play.walk.head([0, -1]);
    for (let n = 0; n < 200; n++) { k.play.tick(); }
    expect(from - crate()[1]!).toBeGreaterThan(1.5);
    const stopped = k.use('rathole', 'grain_store').lines;
    expect([open.join(' '), stopped.join(' ')]).toEqual([expect.stringContaining('gnawed'), expect.stringContaining('stopped')]);
    expect(k.use('crate', 'grain_store').lines.join(' ')).toContain('against the hole');
  });
  it('keep food and no books', () => {
    const held = Object.entries(Kitchens.hall.held!).filter(([name]) => rooms.some(r => name.startsWith(`${r}/`)));
    expect(held.length).toBeGreaterThan(8);
    expect(held.filter(([, h]) => h.books).map(([name]) => name)).toEqual([]);
  });
});

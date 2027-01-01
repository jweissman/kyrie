import { describe, expect, it } from 'bun:test';
import { LooseThings, Overhead, PlanGlass, PlanStops, Reach, Runs, type Box, type Point } from 'kyr-cartographer';
import { ArenaSheets } from '../src/topology/arenas/arena-sheets';
import { ArenaBook } from '../scripts/arenas/arena-book';
import { ArenaTellings } from '../scripts/arenas/arena-told';
import { ArenaLinks } from '../src/topology/arenas/arena-links';
import { Arenas } from '../src/topology/arenas/arenas';
import { HallOfTheTree } from '../src/topology/arenas/hall-of-the-tree';
import { TheUndercroft } from '../src/topology/arenas/the-undercroft';

// The places the survival game is fought in (OR-14116): nothing is painted here, and all that whoever plays in one is
// told is asked of the grids it is told by.
describe.each([...Arenas.kinds])('the arena %s', kind => {
  const keys = ['one', 'two', 'three'];
  it('is some eighty squares or more across, and every ground of it that would hold a body can be come to', () => {
    for (const key of keys) {
      const arena = ArenaBook.all.of(kind, key), sheet = ArenaSheets.of(arena);
      expect([key, ArenaSheets.wrong(arena)]).toEqual([key, []]);
      expect([sheet.wide >= 80, sheet.spawns.length >= 8]).toEqual([true, true]);
      expect(sheet.spawns.filter(s => s.wide).length * 2).toBeGreaterThanOrEqual(sheet.spawns.length);
      const all = sheet.wide * sheet.tall * sheet.fine ** 2;
      const [step, bolt] = [sheet.step, sheet.bolt].map(runs => Runs.laid(runs, all));
      // Something stops a step, and lets a bolt over it.
      expect(step!.some((stopped, s) => stopped && !bolt![s])).toBe(true);
    }
  }, 20000);
  it('is the same for the same key, and is laid out in less than a second for every ten thousand squares', () => {
    const from = performance.now(), sheet = ArenaSheets.of(ArenaBook.all.of(kind, 'one')), took = performance.now() - from;
    expect(took).toBeLessThan(1000 * Math.max(1, sheet.wide * sheet.tall / 10000));
    expect(ArenaSheets.of(ArenaBook.all.of(kind, 'one'))).toEqual(sheet);
    expect(new Set(keys.map(key => JSON.stringify(ArenaBook.all.of(kind, key).record))).size).toBeGreaterThan(1);
  });
  it('says in a line what it asks of whoever fights there', () => {
    const { asks, name } = ArenaBook.all.of(kind, 'one');
    expect([asks.length > 20 && asks.length < 160, name.length > 0]).toEqual([true, true]);
  });
});
// Each way that leads anywhere, and the one it leads to.
describe('the ways of the arenas', () => {
  const laid = [...Arenas.kinds, ...Arenas.others].map(kind =>
    ArenaSheets.sheet(ArenaBook.all.laid(kind, 'one')));
  const by = new Map(laid.map(({ kind, spawns }) => [kind, new Map(spawns.map(s => [s.id, s]))]));
  it('lead to one another and back, and none that is barred leads anywhere', () => {
    for (const { kind, spawns } of laid) {
      for (const { id, to, shut, through } of spawns) {
        expect([kind, id, !!to && !!shut, !to || !!through]).toEqual([kind, id, false, true]);
        const other = to && by.get(to.arena);
        // One goes out by it alone, and it is barred to whoever would come in there.
        const back = ArenaLinks.out[`${kind} ${id}`] ? undefined : { arena: kind, way: id };
        if (other) { expect([to.way, other.get(to.way)?.to]).toEqual([to.way, back]); }
      }
    }
  });
  it('are each known by a name that no other of the same arena has', () => {
    for (const { kind, spawns } of laid) {
      expect([kind, new Set(spawns.map(s => s.id)).size]).toEqual([kind, spawns.length]);
    }
  });
  it('name the part of the castle behind each door of the hall that is shut, and the great gate says why it is', () => {
    const told = ArenaTellings.of(laid.find(l => l.kind === 'hall-of-the-tree')!).spawns.filter(s => s.shut ?? s.key);
    expect(told.filter(s => !s.told).map(s => s.id)).toEqual([]);
    expect(new Set(told.map(s => s.told!.title)).size).toBe(told.length);
    expect(told.find(s => s.id === 'great_gate')?.told?.says).toContain('letter');
  });
  it('are come in by clear of the ground that would take one back', () => {
    for (const { kind, spawns } of laid) {
      for (const { id, at: [x, y], through } of spawns) {
        const [l, t, w, h] = through ?? [0, 0, 0, 0];
        expect([kind, id, x > l && x < l + w && y > t && y < t + h]).toEqual([kind, id, false]);
      }
    }
  });
});
describe('the hall of the tree', () => {
  const laid = ArenaBook.all.laid('hall-of-the-tree', 'one'), { plan } = laid, sheet = ArenaSheets.sheet(laid);
  const { crystals = [], water = [], start, wide, fine, from: [ox, oy] = [0, 0] } = sheet;
  const stopped = Runs.laid(sheet.step, wide * sheet.tall * fine ** 2);
  const at = ([x, y]: Point): number => stopped[Math.floor(y * fine) * wide * fine + Math.floor(x * fine)]!;
  it('has a stone for each class about where one starts, solid, and with room to stand before it', () => {
    expect(crystals.map(c => c.of).sort()).toEqual(['bard', 'cleric', 'mage', 'monk', 'mystic', 'ranger', 'thief',
      'warrior']);
    expect(new Set(crystals.map(c => c.cut)).size).toBe(8);
    for (const c of crystals) {
      const far = Math.hypot(c.at[0] - start.at[0], c.at[1] - start.at[1]);
      expect([c.of, Math.round(far * 10), at(c.at), at(c.stand)]).toEqual([c.of, 129, 1, 0]);
      expect(sheet.pointed.some(p => p.name === c.name)).toBe(true);
    }
  });
  // A place of it as the hall itself tells it, whatever has been built on to that since.
  const own = ([x, y]: Point): Point => [x + ox, y + oy];
  it('has a pool that is gone into over its rim, and tells of its fires', () => {
    expect(water.filter(w => w.name.startsWith('hall/')).map(w => [w.name, at(own([234, 50])), at(own([225, 50]))])).toEqual([['hall/moon_pool', 0, 0]]);
    expect(water[0]!.seen.every(([x, y]) => Math.hypot(x - 234 - ox, y - 50 - oy) < 8.7)).toBe(true);
    expect(sheet.fires.filter(f => /^(hall|chapel)\//.test(f.name)).length).toBe(32);
  });
  it('outlines its great things as they stand, and not by the ground they take', () => {
    for (const kind of ['effigy', 'instrument', 'shrinework']) {
      const { at: [x, y, w, h], outline, high = 0 } = sheet.pointed.find(p => p.kind === kind)!;
      const ups = outline.map(p => p[1]), corners = outline.filter(([a, b]) => (a === x || a === x + w)
        && (b === y || b === y + h));
      expect([kind, high > 0.5, Math.max(...ups) - Math.min(...ups) > h / 2, corners]).toEqual([kind, true, true, []]);
    }
  });
  // The new moon at the top, the full one at the foot, and the month between them as a clock goes.
  it('tells where each phase of the moon lies, clear of anything that would stop a step', () => {
    const { phases = [] } = sheet;
    expect(phases.map(p => p.nth)).toEqual(Array.from({ length: 12 }, (_, i) => i));
    expect([phases[0]!.at, phases[3]!.at, phases[6]!.at, phases[9]!.at])
      .toEqual([own([234, 38]), own([246, 50]), own([234, 62]), own([222, 50])]);
    for (const { at: [x, y], reach } of phases) {
      for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        expect(at([x + dx * reach * 0.9, y + dy * reach * 0.9])).toBe(0);
      }
    }
  });
  // One ground, and no page between: the altar is walked to from the star.
  it('has a chapel behind the throne by a low door, with a vestry at its side, and the hall is not moved by it', () => {
    const grid = PlanStops.of(LooseThings.apart(plan).floor);
    // Before the altar, and in the vestry: one comes to either, and nobody twice as broad does.
    const [left, top] = plan.rooms.find(r => r.id === 'chapel')!.at, to = [[4.5, 3.4], [12, 2]] as const;
    const come = [1, 2].map(across => {
      const reach = new Reach(grid, across), far = reach.from(start.at);
      return to.map(([x, y]) => far[reach.point([left + x, top + y])]! > 0);
    });
    expect(come).toEqual([[true, true], [false, false]]);
    expect(PlanGlass.of(plan).map(w => [w.room, w.side, w.openings.length])).toEqual([['chapel', 3, 3]]);
  });
  it('is the hall that it was before that was built on to it, to the last point of its stone', () => {
    const alone = ArenaSheets.plan(HallOfTheTree.alone('one', ArenaBook.props));
    for (const [x, y] of [[24, 14], [150, 44]] as const) {
      const [was, is] = [{ of: alone, part: [x, y, 9, 8] as Box }, { of: plan, part: [x + ox, y + oy, 9, 8] as Box }]
        .map(({ of, part }) => Buffer.from(ArenaSheets.relief(of, 12, { part }).picture().rgba));
      expect([x, Buffer.compare(was!, is!)]).toEqual([x, 0]);
    }
  }, 20000);
});
describe('the undercroft', () => {
  it('is one great floor to fight on, with foes from every side in rows, whatever its key', () => {
    for (const key of ['one', 'two', 'three']) {
      const arena = TheUndercroft.of(key), sheet = ArenaSheets.of(arena);
      expect([key, ArenaSheets.wrong(arena)]).toEqual([key, []]);
      // Eight mouths, three abreast out of each, and nobody gone out by one.
      const mouths = sheet.spawns.filter(s => s.id.startsWith('mouth'));
      expect([mouths.length, mouths.filter(s => s.through ?? s.to ?? s.shut)]).toEqual([24, []]);
      expect(sheet.spawns.find(s => s.id === 'up')).toMatchObject({ up: true, to: { way: 'near_stair' } });
    }
  });
  it('has the roots of the tree through its roof, which stop a step and a bolt and have no crown over it', () => {
    const { plan } = ArenaBook.all.laid('the-undercroft', 'one'), on = PlanStops.of(plan), { trees = [] } = plan.shapes ?? {};
    expect(trees.length).toBeGreaterThan(2);
    for (const { at: [x, y] } of trees) {
      const s = Math.floor(y * on.fine) * on.wide + Math.floor(x * on.fine);
      expect([on.step[s], on.bolt[s]]).toEqual([1, 1]);
    }
    expect(Overhead.of(plan)).toEqual([]);
  });
  it('is gone down to by a stair some ten squares from where a calling is taken', () => {
    const { crystals = [], spawns, plan } = ArenaBook.all.laid('hall-of-the-tree', 'one');
    const { stand } = crystals.find(c => c.of === 'mage')!, { at, to } = spawns.find(s => s.id === 'near_stair')!;
    const reach = new Reach(PlanStops.of(LooseThings.apart(plan).floor), 1);
    expect(to).toEqual({ arena: 'the-undercroft', way: 'up' });
    expect(Math.hypot(at[0] - stand[0], at[1] - stand[1])).toBeWithin(8, 15);
    expect(reach.from(stand)[reach.point(at)]! >= 0).toBe(true);
  });
});
describe('a floor under the hall', () => {
  it('is another at every depth, goes down from each, and has no room that cannot be come to', () => {
    const floors = [1, 2, 3].map(deep => ArenaBook.all.laid(`under-the-hall${deep > 1 ? `-${deep}` : ''}`, 'one'));
    for (const [i, { plan, start, spawns }] of floors.entries()) {
      const reach = new Reach(PlanStops.of(LooseThings.apart(plan).floor), 1), far = reach.from(start);
      const { width } = plan;
      expect(spawns.find(s => s.id === 'down')?.to?.arena).toBe(`under-the-hall-${i + 2}`);
      const lost = plan.rooms.filter(r => !r.squares.some(s =>
        far[reach.point([s % width + 0.5, Math.floor(s / width) + 0.5])]! >= 0));
      expect([i, plan.rooms.length > 5, lost.map(r => r.id)]).toEqual([i, true, []]);
    }
    expect(new Set(floors.map(f => JSON.stringify(f.plan.rooms.map(r => r.at)))).size).toBe(3);
  });
});

import { describe, expect, it } from 'bun:test';
import { FloorPlanner, PlanChecks, PlanKept, PlanKnown, PlanWalked, type FloorPlan, type Known, type PlanAsked } from '../src/index';
import { Floors } from './floors';
import { BathHouse } from './use-book';

// A floor walked room by room by its ways: what is known at each step, as whoever goes there comes to know it.
class Walked {
  static steps(asked: PlanAsked): Known[] {
    const out: Known[] = [], seen = new Set<string>(), next = [asked.places[0]!.id];
    for (let room = next.shift(); room !== undefined; room = next.shift()) {
      if (seen.has(room)) { continue; }
      seen.add(room);
      const ways = asked.ways.filter(w => seen.has(w.a) || seen.has(w.b));
      for (const w of ways) { if (w.a === room || w.b === room) { next.push(w.a === room ? w.b : w.a); } }
      out.push({ rooms: new Set(seen), ways: new Set(ways.map(w => w.id)),
        leaving: new Set(asked.leaving.filter(l => seen.has(l.from)).map(l => l.id)) });
    }
    return out;
  }
}
// Nothing on it, in any part of it, that names or stands where something not known does.
describe('a floor known in part', () => {
  const floors = [5, 7, 8, 13].map(n => Floors.asked(n)), plans = floors.map(a => FloorPlanner.plan(a, BathHouse.book));
  const steps = floors.map((a, n) => Walked.steps(a).map(known => ({ known, plan: PlanKnown.of(plans[n]!, known) })));
  it('is at every step the one before it with something added', () => {
    for (const walk of steps) {
      expect(walk.length).toBeGreaterThan(2);
      for (const [i, { plan }] of walk.entries()) {
        if (i) { expect(PlanKept.moved(walk[i - 1]!.plan, plan)).toEqual([]); }
      }
    }
    expect(steps.some(walk => walk.some(({ plan }) => plan.ways.some(w => w.open !== undefined)))).toBeTrue();
  });
  it('has nothing on it of a room not seen, or of a way not known', () => {
    for (const [n, walk] of steps.entries()) {
      for (const { known, plan } of walk) {
        const hidden = plans[n]!.rooms.filter(r => !known.rooms.has(r.id));
        const about = new Set(hidden.flatMap(r => r.squares));
        expect(plan.rooms.map(r => r.id).sort()).toEqual([...known.rooms].sort());
        expect(plan.floor.filter((lying, s) => lying && about.has(s))).toEqual([]);
        expect([...plan.ways.map(w => w.id), ...plan.doors.map(d => d.way)].filter(id =>
          !known.ways.has(id))).toEqual([]);
        expect([...plan.fixtures, ...plan.leaving].filter(f => !known.rooms.has(f.room!))).toEqual([]);
      }
    }
  });
  it('has a way that nobody can go along only as its two ends, with rock between, and all of it again when they can', () => {
    for (const plan of plans) {
      const all = { rooms: new Set(plan.rooms.map(r => r.id)), ways: new Set(plan.ways.map(w => w.id)),
        leaving: new Set(plan.leaving.map(l => l.id)) };
      for (const [i, { id, a, squares }] of plan.ways.entries()) {
        const now = PlanKnown.of(plan, { ...all, stopped: new Set([id]) }), left = now.ways.filter(w => w.id === id);
        expect(left.map(w => [w.squares.length, w.stopped])).toEqual(squares.length < 5 ? [] : [[2, true], [2, true]]);
        if (i < 2) { expect([id, PlanWalked.wrong(now)]).toEqual([id, []]); }
        expect(now.doors.some(d => d.way === id)).toBe(false);
        const near = PlanKnown.of(plan, { ...all, rooms: new Set([a]), stopped: new Set([id]) }).ways
          .filter(w => w.id === id);
        expect(near.map(w => [w.stopped, w.open !== undefined, w.squares.length < squares.length]))
          .toEqual([[true, true, true]]);
      }
    }
  });
  it('leaves out a thing of the world\'s until it is found', () => {
    const asked: PlanAsked = { seed: 'k', made: 'cut', age: 0, wet: 0, ways: [], leaving: [],
      places: [{ id: 'vault', at: [0, 0], has: [{ id: 'hoard', kind: 'chest' }] }] }, plan = FloorPlanner.plan(asked, BathHouse.book);
    const chests = [[], ['hoard']].map(things => PlanKnown.of(plan, { rooms: new Set(['vault']), ways: new Set(),
      leaving: new Set(), things: new Set(things) }).fixtures.filter(f => f.kind === 'chest').length);
    expect(chests).toEqual([0, 1]);
  });
});
// What is added to a floor in play, or was hidden on it: laid as if it had not been there, and then about what stands.
describe('a floor added to', () => {
  it('has all that stood where it stood, each time', () => {
    for (const n of [5, 6, 8, 10, 11, 13]) {
      for (const later of [1, 2, 3]) {
        const [was, now] = Floors.kept(n, later);
        expect([n, later, PlanKept.moved(was, now)]).toEqual([n, later, []]);
      }
    }
    expect([5, 6, 8, 10, 11, 13].some(n => Floors.asked(n).places.some(p => p.later))).toBeTrue();
  });
  it('is said in words to have moved, where it has', () => {
    const [was, now] = Floors.kept(5, 1), moved = structuredClone(now);
    moved.rooms[0]!.at = [...moved.rooms[0]!.at.slice(0, 3), 99] as unknown as FloorPlan['rooms'][number]['at'];
    moved.fixtures.push({ kind: 'rubble', room: was.rooms[0]!.id, at: [1, 1, 1, 1], facing: 1 });
    expect(PlanKept.moved(was, moved).map(w => w.slice(0, 8))).toEqual(['was r0 p', 'has come'].map(w =>
      w === 'was r0 p' ? `was r0 ${was.rooms[0]!.use}`.slice(0, 8) : w));
    expect(PlanChecks.wrong(now)).toEqual([]);
  });
});

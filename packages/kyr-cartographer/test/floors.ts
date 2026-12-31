import { Chance } from '../src/chance';
import { FloorPlanner, type AskedWay, type Degree, type FloorPlan, type Made, type PlanAsked, type Point,
  type Shut, type UseBook, type WayKind } from '../src/index';
import { BathHouse } from './use-book';

// Floors asked for by chance, harder than anybody would write: rooms strewn over their cells with gaps between, a way
// to each from another, and more ways besides between any two, near or far, some shut and some found only later.
export class Floors {
  static asked(n: number, { uses }: UseBook = BathHouse.book): PlanAsked {
    const seed = `floor ${n}`, c = new Chance(seed), across = c.whole('across', 2, 4), down = c.whole('down', 2, 4);
    const cells = Array.from({ length: across * down }, (_, i): Point => [i % across, Math.floor(i / across)])
      .filter((_, i) => i < 2 || c.of(`cell ${i}`) < 0.75);
    const places = cells.map((at, i) => ({ id: `r${i}`, at, use: c.pick(`use ${i}`, Object.keys(uses)),
      ...i > 2 && c.of(`later ${i}`) < 0.25 ? { later: c.whole(`time ${i}`, 1, 3) } : {},
      ...c.of(`has ${i}`) < 0.2 ? { has: [{ id: `hoard ${i}`, kind: 'chest' as const }] } : {} }));
    const last = places.length - 1;
    const pairs = [...places.slice(1).map((_, i) => [Math.max(0, i - c.whole(`from ${i}`, 0, 2)), i + 1]),
      ...Array.from({ length: Math.floor(places.length / 2) }, (_, i) => 
        [c.whole(`a ${i}`, 0, last), c.whole(`b ${i}`, 0, last)])] as [number, number][];
    const kinds: WayKind[] = ['passage', 'arch', 'door', 'gate', 'crawl', 'steps'];
    const shuts: Shut[] = ['hidden', 'locked', 'barred'];
    const ways = pairs.filter(([a, b]) => a !== b).map(([a, b], i): AskedWay => ({ id: `w${i}`, a: `r${a}`, b: `r${b}`,
      kind: c.pick(`kind ${i}`, kinds), ...c.of(`shut ${i}`) < 0.2 ? { shut: c.pick(`how ${i}`, shuts) } : {},
      ...c.of(`cut ${i}`) < 0.15 ? { later: c.whole(`when ${i}`, 1, 3) } : {} }));
    return { seed, made: c.pick<Made>('made', ['built', 'cut', 'cave']), age: n % 4 as Degree, wet: n % 3 as Degree,
      places, ways, leaving: [{ id: 'up', from: 'r0', goes: 'up', by: 'stair' },
        { id: 'down', from: `r${last}`, goes: 'down', by: n % 2 ? 'ladder' : 'stair' },
        { id: 'out', from: `r${last >> 1}`, goes: 'out', by: 'passage' }] };
  }
  // The same floor as it was before what came at a time, and after it, had come.
  static before(asked: PlanAsked, later: number): PlanAsked {
    const places = asked.places.filter(p => (p.later ?? 0) < later), ids = new Set(places.map(p => p.id));
    return { ...asked, places, leaving: asked.leaving.filter(l => ids.has(l.from)),
      ways: asked.ways.filter(w => (w.later ?? 0) < later && ids.has(w.a) && ids.has(w.b)) };
  }
  // Both laid out: as it was, and as it is, which is the same for each of its befores and is laid once.
  static kept(n: number, later: number): [was: FloorPlan, now: FloorPlan] {
    const now = this.laid.get(n) ?? FloorPlanner.plan(this.asked(n), BathHouse.book);
    this.laid.set(n, now);
    return [FloorPlanner.plan(this.before(this.asked(n), later), BathHouse.book), now];
  }
  private static readonly laid = new Map<number, FloorPlan>();
}

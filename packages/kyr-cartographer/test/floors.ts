import { Chance } from '../src/chance';
import type { AskedWay, Degree, Made, PlanAsked, Point, RoomUse, Shut, WayKind } from '../src/index';
import { RoomUses } from '../src/room-uses';

// Floors asked for by chance, harder than anybody would write: rooms strewn over their cells with gaps between, a way
// to each from another, and more ways besides between any two, near or far, some shut and some found only later.
export class Floors {
  static readonly uses = Object.keys(RoomUses.all) as RoomUse[];
  static asked(n: number): PlanAsked {
    const seed = `floor ${n}`, c = new Chance(seed), across = c.whole('across', 2, 5), down = c.whole('down', 2, 5);
    const cells = Array.from({ length: across * down }, (_, i): Point => [i % across, Math.floor(i / across)])
      .filter((_, i) => i < 2 || c.of(`cell ${i}`) < 0.75);
    const places = cells.map((at, i) => ({ id: `r${i}`, at, use: c.pick(`use ${i}`, this.uses),
      ...i > 2 && c.of(`later ${i}`) < 0.15 ? { later: true } : {},
      ...c.of(`has ${i}`) < 0.2 ? { has: [{ id: `hoard ${i}`, kind: 'chest' as const }] } : {} }));
    const last = places.length - 1, any = (what: string) => c.whole(what, 0, last);
    const pairs = [...places.slice(1).map((_, i) => [Math.max(0, i - c.whole(`from ${i}`, 0, 2)), i + 1]),
      ...Array.from({ length: Math.floor(places.length / 2) }, (_, i) => [any(`a ${i}`), any(`b ${i}`)])] as [number, number][];
    const kinds: WayKind[] = ['passage', 'arch', 'door', 'gate', 'crawl', 'steps'], shuts: Shut[] = ['hidden', 'locked', 'barred'];
    const ways = pairs.filter(([a, b]) => a !== b).map(([a, b], i): AskedWay => ({ id: `w${i}`, a: `r${a}`, b: `r${b}`,
      kind: c.pick(`kind ${i}`, kinds), ...c.of(`shut ${i}`) < 0.2 ? { shut: c.pick(`how ${i}`, shuts) } : {} }));
    return { seed, made: c.pick<Made>('made', ['built', 'cut', 'cave']), age: n % 4 as Degree, wet: n % 3 as Degree,
      places, ways, leaving: [{ id: 'up', from: 'r0', goes: 'up', by: 'stair' },
        { id: 'down', from: `r${last}`, goes: 'down', by: n % 2 ? 'ladder' : 'stair' },
        { id: 'out', from: `r${last >> 1}`, goes: 'out', by: 'passage' }] };
  }
}

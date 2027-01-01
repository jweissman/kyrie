import type { Point } from '../plan-types';
import { CityGreat } from './city-great';
import { Convexes } from './convex';
import { CityWorks, type CityWork } from './city-work';

interface Ring { id: string; quarter: string; high: number; thick: number; tower: number; each: number }

// The walls: of the city, about all that is within it, with a tower at each turn and a gate where a road goes out; and
// of the castle, about its ground.
export class CityWalls {
  private constructor(private readonly work: CityWork) {}
  static all(work: CityWork): void {
    const walls = new CityWalls(work), { book: { land: { walls: { high, thick, tower } } }, net, seats } = work;
    for (const [i, { of, ends }] of CityWorks.rim(work, n => CityWorks.walled(work, n)).entries()) {
      if (of.length > 12) { walls.ring(of, ends, { id: `wall ${i}`, quarter: 'wall', high, thick, tower, each: 62 }); }
    }
    for (const { of, ends } of CityWorks.rim(work, n => work.cells[n]!.seed.of === 'castle').slice(0, 1)) {
      const from = ends.indexOf(net.near(seats.gate, end => ends.includes(end)));
      walls.line([...of.slice(from), ...of.slice(0, from), of[from]!], { id: 'curtain', quarter: 'castle', high: high + 4,
        thick, tower: tower + 2, each: 74 }, [true, true]);
    }
  }
  // All the way round, but where the river comes in and where a gate is.
  private ring(of: readonly Point[], ends: readonly string[], ring: Ring): void {
    const { work: { gates, bank } } = this, n = of.length, wet = (i: number): boolean =>
      Math.abs(Math.abs(of[i % n]![1]) - bank) < 0.5 && Math.abs(Math.abs(of[(i + 1) % n]![1]) - bank) < 0.5;
    const first = Math.max(0, of.findIndex((_, i) => wet(i + n - 1) && !wet(i)));
    let line: Point[] = [], from = false, k = 0;
    const end = (gate: boolean): void => {
      if (line.length > 1) { this.line(line, { ...ring, id: `${ring.id} ${k++}` }, [from, gate]); }
    };
    for (let j = 0; j <= n; j++) {
      const i = (first + j) % n, at = of[i]!, gate = gates.includes(ends[i]!);
      line.push(at);
      if (!gate && !wet(i) && j < n) { continue; }
      end(gate); from = gate; line = gate ? [at] : [];
      if (gate && j < n) { this.gate(of[(i + n - 1) % n]!, at, of[(i + 1) % n]!, ring); }
    }
  }
  // A length of wall on the sheet, drawn back at an end where there is a gate, with its towers and the walk on it.
  private line(of: readonly Point[], { id, quarter, high, thick, tower, each }: Ring, back: readonly [boolean, boolean]): void {
    const { work: { land, made } } = this, all = [...of], gap = 9;
    for (const [i, is] of back.entries()) {
      if (!is) { continue; }
      const [at, to] = i ? [all.length - 1, all.length - 2] : [0, 1], [p, q] = [all[at]!, all[to]!];
      const t = gap / Math.hypot(q[0] - p[0], q[1] - p[1]);
      all[at] = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
    }
    const by = { pattern: 'wall', from: [quarter] }, line = CityWorks.round(land.line(all));
    made.walls.push({ id, by, line, high, thick });
    made.ways.push({ id: `walk ${id}`, by: { pattern: 'wall walk', from: [id] }, kind: 'wall-walk', line, wide: thick - 1.4,
      paved: 'ashlar' });
    let far = each;
    for (const [i, p] of all.entries()) {
      const q = all[i + 1] ?? p, long = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (i && far > each * 0.45) { this.tower(p, `${id} ${i}`, { high, tower, quarter }); far = 0; }
      for (; far + long > each * 1.4;) {
        const t = (each - far) / long;
        if (t > 1 || t <= 0) { break; }
        this.tower([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], `${id} ${i} ${Math.round(t * 99)}`, { high, tower, quarter });
        far -= each;
      }
      far += long;
    }
  }
  private tower(at: Point, id: string, { high, tower, quarter }: Pick<Ring, 'high' | 'tower' | 'quarter'>): void {
    const { work: { chance } } = this, coned = chance.of(`coned ${id}`) < 0.55, w = tower;
    CityGreat.stand(this.work, { id: `tower ${id}`, name: 'wall tower', quarter, by: { kind: 'tower', size: [w, w], parts: [
      { at: [-w / 2, -w / 2, w, w], round: 8, high: high + 6, walls: 'rubble', covered: coned ? 'slate' : 'lead', storeys: 3,
        windows: 'slits', roof: coned ? 'cone' : 'battlement', rise: coned ? w * 1.1 : 0 }] } }, { at, turn: 0 });
  }
  private gate(a: Point, at: Point, b: Point, { high, tower, quarter }: Ring): void {
    const turn = Math.atan2(b[1] - a[1], b[0] - a[0]), w = tower + 2;
    CityGreat.stand(this.work, { id: `gate ${Math.round(at[0])} ${Math.round(at[1])}`, name: 'city gate', quarter,
      by: { kind: 'gate', size: [w * 2 + 9, w], parts: [
        { at: [4.5, -w / 2, w, w], both: true, high: high + 10, walls: 'ashlar', covered: 'slate', roof: 'cone', rise: w * 1.3, round: 8,
          storeys: 4, windows: 'slits' },
        { at: [-4.5, -3, 9, 6], foot: 8, high: high - 4, walls: 'ashlar', roof: 'battlement', storeys: 1, windows: 'small' }] } },
    { at, turn });
    void Convexes;
  }
}

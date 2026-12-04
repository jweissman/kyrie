import type { Frame } from '../../src/creation/protocol';
import type { RegionChart } from '../../src/presentation/screen-types';
import { HexGrid } from './board/hex-grid';

// The way a journey went over the land, hex by hex, as the engine made it: from where the company stood, by each place
// it came to on the way, along each known way's own course between them (its road, or its path), to the hex it came
// to, where it arrived or where it was stopped short. Walked on the map before what came of it is told (the owner,
// 5 November: travel shown as it really went, never a walk drawn over a jump).
export class JourneyCourse {
  static of(before: Frame, after: Frame): number[] | undefined {
    const a = before.screen.region?.land, region = after.screen.region, b = region?.land;
    if (!a || !region || !b || a.width !== b.width || a.cover !== b.cover || a.here === undefined
      || b.here === undefined || b.here === a.here) { return undefined; }
    const from = before.screen.region!.areas.find(x => x.here)?.id;
    const stops = [from, ...(after.travel?.legs ?? []).map(l => l.id && JourneyCourse.stop(region, l.id))]
      .filter((x, i, all): x is string => !!x && x !== all[i - 1]);
    const way = [a.here];
    for (let i = 1; i < stops.length; i++) {
      way.push(...JourneyCourse.between(region, stops[i - 1]!, stops[i]!, way.at(-1)!));
    }
    const end = way.indexOf(b.here), cells = end >= 0 ? way.slice(0, end + 1) : [...way, b.here];
    return JourneyCourse.unlooped(cells.filter((c, i) => c !== cells[i - 1]), region.land!);
  }
  // The way a journey set out for now would go, hex by hex, by the itinerary's own stops: the map had drawn its own
  // shortest way over the hexes, and the journey went by the known ways, another way (the owner, 10 November).
  static planned(screen: Frame['screen'], id?: string): number[] | undefined {
    const plans = [...screen.destinations ?? [], ...screen.roads ?? [], ...screen.around ?? [], ...screen.mapped ?? []];
    const d = id === undefined ? undefined : plans.find(x => x.id === id);
    return JourneyCourse.along(screen, d?.stops);
  }
  // The same, by a journey's stops as the engine plans them (see the plan request).
  static along(screen: Frame['screen'], by?: string[]): number[] | undefined {
    const region = screen.region, here = region?.land?.here, from = region?.areas.find(x => x.here)?.id;
    if (!region || here === undefined || !from || !by?.length) { return undefined; }
    const stops = [from, ...by.map(s => JourneyCourse.stop(region, s))].filter((x, i, all) => x !== all[i - 1]);
    const way = [here];
    for (let i = 1; i < stops.length; i++) {
      way.push(...JourneyCourse.between(region, stops[i - 1]!, stops[i]!, way.at(-1)!));
    }
    // As far as the hex it comes to, as a walk is (see of): where the place gone to stands on the map, which for a site
    // in a wood is its own hex, not the wood's (the walk to the charcoal-burners' clearing had gone a hex past the way
    // laid to it: the owner, 11 November).
    const mark = region.land!.marks.find(m => m.id === by.at(-1))?.cell;
    const to = mark ?? JourneyCourse.cell(region, stops.at(-1)!);
    const end = to === undefined ? -1 : way.indexOf(to);
    const cells = end >= 0 ? way.slice(0, end + 1) : mark === undefined ? way : [...way, mark];
    return JourneyCourse.unlooped(cells.filter((c, i) => c !== cells[i - 1]), region.land!);
  }
  // The way walked a hex at a time (the owner's playtest, 20 November, OR-162: "seemingly overshooting the target and
  // doubling back"): a hex jumped to that the way comes to again by its road is not gone to first (the middle of the
  // vale of the Whitewater, 170, had been jumped to from 174 and the road then walked back to it, 173, 172, 171, 170);
  // and a jump still left is walked hex by hex towards where it goes, each step the neighbour nearest it. A spur into
  // a landmark and out again is kept: it is the way the landmark is come to (test/route-weave).
  static unlooped(cells: number[], land: { width: number; height: number }): number[] {
    const grid = new HexGrid(land.width, land.height);
    const kept = cells.filter((c, i) => i === 0 || JourneyCourse.next(grid, cells[i - 1]!, c)
      || cells.indexOf(c, i + 1) < 0);
    const out: number[] = [];
    for (const c of kept) {
      const last = out.at(-1);
      if (last !== undefined && !JourneyCourse.next(grid, last, c)) {
        out.push(...JourneyCourse.walk(grid, last, c));
      }
      out.push(c);
    }
    return out;
  }
  // The hexes between two, a step at a time, each the neighbour nearest the end (the end itself not among them).
  private static walk(grid: HexGrid, from: number, to: number): number[] {
    const out: number[] = [];
    for (let at = from, n = 0; n < 64; n++) {
      const step = grid.neighbours(at)
        .reduce((x, y) => JourneyCourse.near(grid, y, to) < JourneyCourse.near(grid, x, to) ? y : x);
      if (step === to || JourneyCourse.near(grid, step, to) >= JourneyCourse.near(grid, at, to)) { break; }
      out.push(step); at = step;
    }
    return out;
  }
  private static next(grid: HexGrid, a: number, b: number): boolean { return grid.neighbours(a).includes(b); }
  private static near(grid: HexGrid, c: number, to: number): number {
    return grid.centre(c).distanceTo(grid.centre(to));
  }
  // Where a journey comes to, as the map stands it: the place, or what the map draws it within; a stretch of open
  // country is its own hex. The chart had a stretch within the wide country or wood it lies in, and the walk to the
  // next hex went by that country's middle, hexes away (the owner, 11 November: "the route preview and executed
  // travel still disagree"; next door, north of Thornhaven, went 221, 140, 90, 201).
  // A landmark of wild country is a stop of its own, at its own hex: the trails across the country had been one stop,
  // and the walk had gone straight from the way in to the way out (the owner, 11 November: routes doubling back).
  private static stop(region: RegionChart, id: string): string {
    return JourneyCourse.tract(region, id) !== undefined || JourneyCourse.mark(region, id) !== undefined
      ? id : region.within[id] ?? id;
  }
  private static area(region: RegionChart, id: string): string {
    return JourneyCourse.tract(region, id) === undefined ? region.within[id] ?? id : id;
  }
  private static mark(region: RegionChart, id: string): number | undefined {
    return region.within[id] !== undefined && region.within[id] !== id
      ? region.land?.marks.find(m => m.id === id)?.cell : undefined;
  }
  private static tract(region: RegionChart, id: string): number | undefined {
    const prefix = region.land?.tracts, n = prefix && id.startsWith(prefix) ? Number(id.slice(prefix.length)) : NaN;
    return Number.isInteger(n) ? n : undefined;
  }
  private static cell(region: RegionChart, id: string): number | undefined {
    const t = JourneyCourse.tract(region, id) ?? JourneyCourse.mark(region, id);
    const a = t === undefined ? region.areas.find(x => x.id === id) : undefined;
    return t ?? (a && a.y * region.land!.width + a.x);
  }
  // From one place to the next: the course of the known way between them, as it runs from the first; else straight to
  // where the next stands.
  private static between(region: RegionChart, stop: string, next: string, last: number): number[] {
    const from = JourneyCourse.area(region, stop), to = JourneyCourse.area(region, next);
    if (from === to) { const c = JourneyCourse.cell(region, next); return c === undefined ? [] : [c]; }
    // Onto a road from a stretch of it the journey stands on: joined there, not at the road's own middle (a1's way
    // to the lone tower had been drawn from the road's stretch at 129 down to 189 and back up the road, 169, 149,
    // 129, before it left it at 109: what is walked is the road from where it was joined).
    const joined = JourneyCourse.tract(region, stop) !== undefined && JourneyCourse.road(region, to, last, last);
    if (joined) { return []; }
    const e = region.edges.find(x => x.course?.length
      && (x.from === from && x.to === to || x.from === to && x.to === from));
    if (e) {
      // From whichever end lies nearer where the journey has got to: a way's course is not always written from its
      // first place (the ford's road to Thornhaven's neighbour ran from the town's end, and the walk jumped a hex).
      const c = e.course!, w = region.land!.width;
      const run = JourneyCourse.far(c.at(-1)!, last, w) < JourneyCourse.far(c[0]!, last, w) ? [...c].reverse() : c;
      // A way that leaves a road where it meets it, from wherever on the road the journey had come to: along the road
      // first (a track to a site from a road's crossing had been drawn jumping the hexes up the road to it).
      return [...run[0] === last ? [] : JourneyCourse.road(region, from, last, run[0]!) ?? [], ...run];
    }
    const t = JourneyCourse.cell(region, next);
    return t === undefined ? [] : JourneyCourse.road(region, from, last, t) ?? [t];
  }
  // Off a road where it crosses a stretch, from where on it the journey had come to: along the road to that stretch,
  // not straight across to it (the owner, 16 November: a way laid jumping hexes; OR-35).
  private static road(region: RegionChart, from: string, last: number, to: number): number[] | undefined {
    const cells = Object.entries(region.land!.roads).find(([id, c]) => (region.within[id] ?? id) === from
      && c.includes(last) && c.includes(to))?.[1];
    if (!cells) { return undefined; }
    const i = cells.indexOf(last), j = cells.indexOf(to);
    return i <= j ? cells.slice(i + 1, j + 1) : cells.slice(j, i).reverse();
  }

  // How far apart two hexes lie on the land, near enough to tell which end of a way is nearer.
  private static far(a: number, b: number, width: number): number {
    return Math.hypot(a % width - b % width, Math.floor(a / width) - Math.floor(b / width));
  }
}

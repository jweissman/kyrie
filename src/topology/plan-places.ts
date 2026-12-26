import { EntityIndex, Spatial, type Module } from 'kyr-lang';
import { HexBoundary } from '../hex-boundary';
import { InstalledBy } from '../installed-by';
import { Bearings } from '../rules/bearings';
import { Depth } from './depth';
import { ModuleGraph } from './module-graph';
import { PlanLayout, type Cell, type Tie } from './plan-layout';
import type { GraphWay } from './place-graph';

// Which way between two of a plan's own, as the module writes it. found: not open when the world begins.
interface Way extends Tie { id: string; found: boolean }
type Plan = ReadonlyMap<string, Cell>;

// Where the places of an enclosure stand on its plan (DR-315, OR-9202): the one reader between a module and the drawing
// made of it (PlanLayout), which every plan, chart and map asks. What it is worked out from is what authors write: what
// each place is within, the ways between them, which side a way says it runs to, and how deep a place lies. Nothing of
// play reads it.
// The places come to by ways open from the start are laid out first and stand from then on; those only found later
// (behind a way hidden until something is known) are set about them, outside what is drawn already, so that no gap in a
// plan says that something is there and nothing on it moves when it is found.
// So are the places another installation sets in it (a going-on's camp beside a town's green, a story's hall): after
// the enclosure's own, about them, so that a town's plan is drawn without them and nothing of the town's moves as one
// is taken up (PendingPlacements, OR-7850).
export class PlanPlaces {
  // name: which enclosure's plan, drawn how; units: what each of its places is drawn as (a room as itself, or as the
  // building or the stretch of country it is in). Worked out once for a module as it stands.
  static of(module: Module, name: string, units: () => ReadonlyMap<string, string>): Plan {
    return HexBoundary.laid(module, `plan ${name}`, () => this.laid(module, units()));
  }
  // The places a module does not hold, or that no way of its own joins (made in play), set about the plan by the ways
  // there are to them now.
  static with(plan: Plan, places: readonly string[], ways: readonly (readonly [string, string])[]): Plan {
    return places.every(p => plan.has(p)) ? plan
      : PlanLayout.of(places, this.merged(ways.map(([a, b]) => ({ a, b }))), plan);
  }
  // Which side a way says its far end lies on, seen from one of its ends.
  static side(module: Module, way: string, from: string): Cell | undefined {
    const runs = this.step(EntityIndex.of(module.entities).byId.get(way)?.runs);
    const first = runs && this.between(module, [from]).values().find(w => w.id === way)?.a;
    return runs && (first === from ? runs : [-runs[0], -runs[1]]);
  }
  private static laid(module: Module, units: ReadonlyMap<string, string>): Plan {
    const all = [...new Set(units.values())], land = this.landed(module, all);
    if (!all.length) { return new Map(); }
    const { ways, out } = this.ways(module, units, land), own = this.own(module, units);
    const tiers = [own, all].flatMap(of => [land.size ? of.filter(u => land.has(u)) : this.open(of, ways, out), of]);
    return tiers.reduce((plan, tier) => this.about(plan, tier, ways), land);
  }
  // A plan with these places too, about those that stand on it.
  private static about(plan: Plan, places: readonly string[], ways: readonly Way[]): Plan {
    const all = new Set([...plan.keys(), ...places]);
    return all.size === plan.size ? plan
      : PlanLayout.of([...all], this.merged(ways.filter(w => all.has(w.a) && all.has(w.b))), plan);
  }
  // Those the installation that has the enclosure declared, its first in the world's order (a country before what is
  // set in it), and none set there by another.
  private static own(module: Module, units: ReadonlyMap<string, string>): string[] {
    const by = [...units].map(([id, unit]) => [InstalledBy.entity(module, id), unit] as const);
    return [...new Set(by.filter(([of]) => of === by[0]![0]).map(([, unit]) => unit))];
  }
  // The places come to by the ways open from the start: of the parts those ways join them in, each with a way out of
  // the enclosure, or the largest where none has one.
  private static open(units: readonly string[], ways: readonly Way[], out: ReadonlySet<string>): string[] {
    const parts = PlanLayout.parts([...units].sort(), ways.filter(w => !w.found));
    const reached = parts.filter(p => p.some(u => out.has(u)));
    return (reached.length ? reached : parts.slice(0, 1)).flat();
  }
  // The ways between two of the plan's own, in the order of their names; and those of its own an open way leaves the
  // enclosure from.
  private static ways(module: Module, units: ReadonlyMap<string, string>, land: Plan):
    { ways: Way[]; out: Set<string> } {
    const { byId } = EntityIndex.of(module.entities), ways: Way[] = [], out = new Set<string>();
    for (const w of this.between(module, units.keys())) {
      const a = units.get(w.a), b = units.get(w.b), found = w.opens === 'found';
      if (a && b) {
        if (a === b || (w.kind === 'overland' && land.has(a) && land.has(b))) { continue; }
        ways.push({ id: w.id, a, b, found, runs: this.step(byId.get(w.id)?.runs), ...this.falls(module, w) });
      } else if (!found) { out.add((a ?? b)!); }
    }
    return { ways: ways.sort((p, q) => p.id < q.id ? -1 : 1), out };
  }
  // The ways of a module by the places they go between, kept with it.
  private static between(module: Module, places: Iterable<string>): Set<GraphWay> {
    const by = HexBoundary.laid(module, 'ways by place', () => {
      const ends = new Map<string, GraphWay[]>();
      for (const w of ModuleGraph.of(module, '').ways) {
        for (const end of [w.a, w.b]) { ends.set(end, [...ends.get(end) ?? [], w]); }
      }
      return ends;
    });
    return new Set([...places].flatMap(p => by.get(p) ?? []));
  }
  // A side as a step east and south.
  private static step(runs?: string): Cell | undefined {
    const at = runs === undefined ? -1 : Bearings.said.indexOf(runs), turn = at * Math.PI / 4;
    return at < 0 ? undefined : [Math.round(Math.cos(turn)), Math.round(Math.sin(turn))];
  }
  // Which end of a stair is the lower: the one under the ground, or the deeper where both are. How deep every place of
  // a world lies is reckoned at once (Depth.reckon), so it is asked only where it decides: asked for every way, it had
  // been two thirds of a plan's laying, on the first way taken into a town.
  private static falls(module: Module, w: GraphWay): { falls?: 1 | -1 } {
    if (!Depth.stair(w.kind)) { return {}; }
    const { byId } = EntityIndex.of(module.entities);
    const [under, over] = [w.b, w.a].map(p => byId.get(p)?.space?.shelter === 'underground') as [boolean, boolean];
    if (under !== over) { return { falls: under ? 1 : -1 }; }
    const [a, b] = under ? [w.a, w.b].map(p => Depth.of(byId, module, p) ?? 0) as [number, number] : [0, 0];
    return a !== b ? { falls: b > a ? 1 : -1 } : {};
  }
  // The ways between one pair of places, as one: the side and the fall the first of them that says any says.
  private static merged(ways: readonly Tie[]): Tie[] {
    const by = new Map<string, Tie>();
    for (const { a, b, runs, falls } of ways) {
      const key = a < b ? `${a}|${b}` : `${b}|${a}`, was = by.get(key), turned = was && was.a !== a ? -1 : 1;
      by.set(key, { a, b, ...was, ...runs && !was?.runs ? { runs: [runs[0] * turned, runs[1] * turned] as const } : {},
        ...falls && !was?.falls ? { falls: falls * turned as 1 | -1 } : {} });
    }
    return [...by.values()];
  }
  // Where the country's own land sets the places of a wild country (a stretch of it, a landmark in it): their hexes, as
  // the map draws them.
  private static landed(module: Module, units: readonly string[]): Plan {
    const line = units[0] ? Spatial.ancestry(EntityIndex.of(module.entities).byId, units[0]) : [];
    const region = line.findLast(e => e.space!.kind === 'region'), chart = region && module.charts?.[region.id];
    const area = line.find(e => ['settlement', 'site', 'level', 'wilderness'].includes(e.space!.kind));
    if (!chart || area?.space!.kind !== 'wilderness') { return new Map(); }
    return new Map(units.filter(u => chart.places[u] !== undefined).map(u =>
      [u, [chart.places[u]! % chart.width, Math.floor(chart.places[u]! / chart.width)]] as const));
  }
}

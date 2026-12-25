import { EntityIndex, type Module } from 'kyr-lang';
import { HexBoundary } from '../hex-boundary';
import { ModuleGraph } from './module-graph';
import type { Leg } from './graph-walks';

// A side of a hex walked out to on foot: its place, the walk to it a day at a time from the open country about the
// town, and which way it lies (a turn from east, south a quarter on).
export interface HexSide { edge: string; walk: Leg[]; turn: number }
// What it costs to go on to a side from a place of its walk and come back to where the walk begins: so many days, and a
// ration for each. begins: from here the walk is set out on; edge: the side gone to.
export interface WalkCost { days: number; rations: number; begins: boolean; edge: string }

// The sides of a module's hexes that are walked out to (the relation edgeward(way, side), which the setting's writer
// says of each of their ways: DR-409, OR-11254), read from the module as its ways are (ModuleGraph).
export class HexBounds {
  static of(module: Module): readonly HexSide[] {
    return HexBoundary.kept(module, 'sides', () => this.read(module));
  }
  // What going on from one place of a side's walk to the next costs, there and back: none where no side's walk goes on
  // from the one to the other.
  static cost(module: Module, from: string, to: string): WalkCost | undefined {
    for (const { edge, walk } of this.of(module)) {
      const at = walk.findIndex(l => l.from === from && l.to === to);
      // A day for each stretch: each ends where the company sleeps.
      if (at < 0) { continue; }
      const days = 2 * walk.length - at;
      return { days, rations: days, begins: at === 0, edge };
    }
    return undefined;
  }
  private static read(module: Module): HexSide[] {
    const said = module.initial.flatMap(c => c.kind === 'assert' && c.call.name === 'edgeward'
      ? [{ way: c.call.args[0]!, edge: c.call.args[1]! }] : []);
    if (!said.length) { return []; }
    const ways = new Map(ModuleGraph.of(module, '').ways.map(w => [w.id, w]));
    return [...Map.groupBy(said, s => s.edge)].map(([edge, own]) => {
      const left = own.flatMap(o => ways.get(o.way) ?? []), walk: Leg[] = [];
      for (let to = edge; ;) {
        const i = left.findIndex(w => w.a === to || w.b === to);
        if (i < 0) { break; }
        const [way] = left.splice(i, 1), from = way!.a === to ? way!.b : way!.a;
        walk.unshift({ way: way!, from, to }); to = from;
      }
      return { edge, walk, turn: this.turn(module, walk) };
    });
  }
  // Which way a side lies: from the last place slept at to it, as its writer set the two.
  private static turn(module: Module, walk: readonly Leg[]): number {
    const byId = EntityIndex.of(module.entities).byId, last = walk.at(-1);
    const [a, b] = [last && byId.get(last.from)?.space?.grid, last && byId.get(last.to)?.space?.grid];
    return a && b ? Math.atan2(b[1] - a[1], b[0] - a[0]) : 0;
  }
}

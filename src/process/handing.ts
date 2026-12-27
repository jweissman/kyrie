import { type Call, type Way, type World, ModuleWriter } from 'kyr-lang';

// What a thing changing hands makes so: whoever has it now is holding one of its kind. `Give wand to party.` writes
// that the wand is handed to the party, and `holding(party, wand)` is asked of what they own; an aim that ended on
// having it had been led to nobody, with the row that gives it on the page (Fendley's friction, 26 December).
type Moves = { call: Call; way?: Way | undefined };
export class Handing {
  // What kind a thing is, a world says; without one, a thing bought or taken is of any.
  static of({ call, way }: Moves, world?: World): { call: Call; way: Way } | undefined {
    const [a, b] = call.args;
    if (!way || !a || !b) { return undefined; }
    switch (call.name) {
      case 'handed': case 'gifts': return { call: ModuleWriter.call('holding', b, world?.one('itemKind', a) ?? a), way };
      case 'usesUp': return { call: ModuleWriter.call('holding', a, world?.one('itemKind', b) ?? b), way: way === 'up' ? 'down' : 'up' };
      case 'ownedItem': return { call: ModuleWriter.call('holding', '?holder', world?.one('itemKind', a) ?? '?kind'), way };
      case 'carries': return { call: ModuleWriter.call('holding', '?holder', world?.one('itemKind', b) ?? '?kind'), way };
      default: return undefined;
    }
  }
  // The names whose writing could make any of these so: their own, and for what is held, those of a thing moved.
  static behind(names: Iterable<string>): ReadonlySet<string> {
    const all = new Set(names);
    return all.has('holding') ? new Set([...all, ...this.moves]) : all;
  }
  private static readonly moves = ['handed', 'gifts', 'usesUp', 'ownedItem', 'carries'];
  // Each thing moved, and what is held by it after.
  static with<M extends Moves>(moved: readonly M[]): (M | { call: Call; way: Way })[] {
    return moved.flatMap(m => [m, ...[this.of(m)].filter(h => h !== undefined)]);
  }
}

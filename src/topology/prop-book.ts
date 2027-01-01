import { PropPatterns, type Part, type Piece, type Recipes } from 'kyr-cartographer';
import { TextHash } from 'kyr-lang';

type Pair = readonly [string, string];
interface Ask extends Omit<Piece, 'prop'> { pick: string; after: number }
export interface PropTable {
  professions: Record<string, Pair>; ancestries: Record<string, Pair>; patterns: Recipes;
  cycles: Record<string, readonly string[]>; rooms: Record<string, readonly Ask[]>;
}

// A bench with two tools, a carved panel with a centre and matching ends, or a composition of its own.
// The panel is an example of craft. It says nothing about the people present.
export class PropBook {
  readonly patterns: PropPatterns;
  private readonly cycles: PropTable['cycles'];
  constructor(private readonly table: PropTable) {
    const tools = Object.entries(table.professions).map(([id, [a, b]]): [string, Part[]] =>
      [`profession/${id}`, [['bench'], [a, 11, 14, 35, 72, 42], [b, 53, 14, 35, 72, 42]]]);
    const panels = Object.entries(table.ancestries).map(([id, [a, b]]): [string, Part[]] =>
      [`ancestry/${id}`, [['pedestal'], [a, 33, 16, 34, 68, 39], [b, 8, 25, 24, 50, 39], [b, 68, 25, 24, 50, 39, 2]]]);
    this.cycles = { ...table.cycles, professions: tools.map(([id]) => id), ancestries: panels.map(([id]) => id) };
    this.patterns = new PropPatterns({ ...table.patterns, ...Object.fromEntries([...tools, ...panels]) });
  }
  pieces(role: string, usual: readonly Piece[], key: string): readonly Piece[] {
    const asks = this.table.rooms[role];
    if (!asks) { return usual; }
    const out = [...usual];
    for (const { pick, after, ...piece } of [...asks].sort((a, b) => b.after - a.after)) {
      const cycle = this.cycles[pick], name = cycle ? cycle[parseInt(TextHash.of(`${key} ${pick}`), 36) % cycle.length]! : pick;
      out.splice(after, 0, { ...piece, prop: this.patterns.of(name) });
    }
    return out;
  }
}

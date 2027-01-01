import { PropPatterns, type Hanging, type Motif, type StructureLand, type Part, type Piece, type Recipes } from 'kyr-cartographer';
import { TextHash } from 'kyr-lang';

type Pair = readonly [string, string];
interface Ask extends Omit<Piece, 'prop' | 'kind'> { pick: string; kind?: Piece['kind']; after: number }
interface FixtureCycle { kinds: readonly Piece['kind'][]; across: number; along: number }
export interface PropTable {
  classes: Record<string, Pair>;
  professions: Record<string, Pair>; ancestries: Record<string, Pair>; patterns: Recipes;
  fixtureCycles: Record<string, FixtureCycle>;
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
  private choose<T extends string>(key: string, cycle: readonly T[]): T {
    return cycle[parseInt(TextHash.of(key), 36) % cycle.length]!;
  }
  hanging(role: string, key: string, land: StructureLand): Hanging | undefined {
    const cut = ['solar', 'guesthall', 'study', 'library'].includes(role) ? 'drape'
      : ['gatehall', 'schoolroom', 'theatre', 'barrack'].includes(role) ? 'pennants'
      : ['hall', 'moot', 'dais', 'guard', 'armoury', 'lecture'].includes(role) ? 'banner' : undefined;
    if (!cut) { return undefined; }
    const trade = ['guard', 'armoury', 'lecture'].includes(role);
    const pairs = trade ? this.table.classes : this.table.ancestries;
    const name = this.choose(`${key} ${trade ? 'classes' : 'ancestries'}`, Object.keys(pairs));
    const dyes = { forest: [29, 115, 85], desert: [34, 111, 147], snow: [165, 46, 57],
      shore: [32, 78, 151], ash: [182, 78, 32], under: [113, 54, 126] } as const;
    return { cut, colour: dyes[land], devices: pairs[name]! as readonly [Motif, Motif] };
  }
  pieces(role: string, usual: readonly Piece[], key: string, land?: StructureLand): readonly Piece[] {
    const asks = this.table.rooms[role] ?? [];
    const out = usual.map((piece): Piece => {
      const kind = piece.kind === 'stool' && ['guard', 'library', 'study', 'theatre', 'archive', 'observatory'].includes(role)
        ? 'chair' : piece.kind;
      if (piece.prop || (kind !== 'table' && kind !== 'chair')) { return piece; }
      const cycle = kind === 'table' ? 'tables' : 'chairs';
      return { ...piece, kind, prop: this.patterns.of(this.choose(`${key} ${cycle}`, this.cycles[cycle]!)) };
    });
    if (land && (['forecourt', 'yard', 'garden', 'ward', 'court', 'millyard'].includes(role)
      || (land === 'under' && ['store', 'cache', 'undercroft'].includes(role)))) {
      for (const [i, name] of this.cycles[land]!.entries()) {
        out.splice(i + 1, 0, { kind: 'wayside', how: 'walls', prop: this.patterns.of(name) });
      }
    }
    for (const { pick, after, ...piece } of [...asks].sort((a, b) => b.after - a.after)) {
      const fittings = this.table.fixtureCycles[pick];
      if (fittings) {
        const { kinds, across, along } = fittings;
        out.splice(after, 0, { ...piece, kind: this.choose(`${key} ${pick}`, kinds), across, along });
        continue;
      }
      if (!piece.kind) { throw new Error(`Missing kind for ${pick} in ${role}`); }
      const cycle = this.cycles[pick], name = cycle ? this.choose(`${key} ${pick}`, cycle) : pick;
      out.splice(after, 0, { ...piece, kind: piece.kind, prop: this.patterns.of(name) });
    }
    return out;
  }
}

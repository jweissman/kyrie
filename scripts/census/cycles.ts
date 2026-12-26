// The cycles' map, read against the catalog (the owner, 25 December: "we already have a cycle of staves but we could
// have a cycle of cycles there, they seem important"). A cycle is one kind of thing with a member for each value of
// an axis: a staff for each school, a ring for each grade, a dragon for each energy.
// data/catalog/cycles.json names each cycle, its axis, its members and its holes, a hole being a gap (to be filled)
// or an exclusion (never), said. This reads it without a world, in a second:
//   each cycle with its members, what the catalog says of each (the spell a staff holds), and its holes;
//   the grid of kind by axis, read from the catalog alone (a blade's energy is its blow's, a wand's school its
//   spell's): the cycle of cycles. Its empty cells are the queue.
// test/small/content-cycles holds the file to the catalog: problems() is empty.
//   bun scripts/census/cycles.ts [--grid] [--cycle great_staves]
import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

export interface Hole { gap?: string; excluded?: string }
export interface Cycle {
  name: string; kind: string; axis: string; of: 'item' | 'variation' | 'ability'; about: string; by?: string;
  members: Record<string, string | string[] | null>; holes?: Record<string, Hole>; beside?: Record<string, string>;
}
export interface CyclesFile {
  about: string; axes: Record<string, string[]>; cycles: Record<string, Cycle>;
  grid: { kinds: string[]; axes: string[]; holes: Record<string, Hole> };
}
type Row = Record<string, unknown>;
interface Effect { damageType?: string }
export type Grid = Record<string, Record<string, Record<string, string[]>>>;

export class ContentCycles {
  static readonly root = resolve(import.meta.dir, '..', '..');
  private static readonly read = new Map<string, Row>();
  private static json(...path: string[]): Row {
    const file = join(this.root, ...path);
    if (!this.read.has(file)) { this.read.set(file, JSON.parse(readFileSync(file, 'utf8')) as Row); }
    return this.read.get(file)!;
  }
  static file(): CyclesFile { return this.json('data', 'catalog', 'cycles.json') as unknown as CyclesFile; }
  private static all?: Record<string, Row>;
  static items(): Record<string, Row> {
    const dir = join(this.root, 'data', 'catalog', 'items');
    return this.all ??= Object.assign({}, ...readdirSync(dir).filter(f => f.endsWith('.json')).sort()
      .map(f => this.json('data', 'catalog', 'items', f).items)) as Record<string, Row>;
  }
  static abilities(): Record<string, Row> {
    const rows = { ...this.json('data', 'catalog', 'orsino', 'abilities.json').abilities as Record<string, Row>,
      ...this.json('data', 'catalog', 'abilities.json').abilities as Record<string, Row> };
    // The grid needs only the inherited school and damage, and the slot on this list.
    const versions = this.json('data', 'catalog', 'spell-versions.json') as Record<string, { from: string; level: number }>;
    for (const [id, v] of Object.entries(versions)) {
      const source = rows[v.from]!;
      rows[id] = { ...source, spell: { ...source.spell as Row, level: v.level } };
    }
    return rows;
  }
  static variations(): Record<string, Row> {
    return this.json('data', 'catalog', 'variations.json').variations as Record<string, Row>;
  }
  static catalog(of: Cycle['of']): Record<string, Row> {
    return of === 'item' ? this.items() : of === 'ability' ? this.abilities() : this.variations();
  }
  // The energy a kind of harm is: its own name, or the vocabulary's for it (electric is lightning); none for a blow's.
  static energy(damageType: string | undefined, energies: string[]): string | undefined {
    const named = this.json('data', 'catalog', 'vocabulary.json').elements as Record<string, string>;
    const energy = damageType ? named[damageType] ?? damageType : undefined;
    return energy && energies.includes(energy) ? energy : undefined;
  }
  private static effects(ability: Row | undefined): Effect[] { return (ability?.effects ?? []) as Effect[]; }
  private static school(ability: Row | undefined): string | undefined {
    return (ability?.spell as { school?: string } | undefined)?.school;
  }
  // The spell a thing lets its bearer cast (grants.ability), or casts when used (a wand's "Cast magic_missile on …").
  static spellOf(item: Row): string | undefined {
    const held = (item.grants as { ability?: string } | undefined)?.ability;
    return held ?? /^Cast ([a-z_]+) /.exec(String(item.use ?? ''))?.[1];
  }
  // The energies of a thing: what its blow adds (hooks), and what it holds off (resistances, resist; never `all`).
  static energiesOf(item: Row, energies: string[]): string[] {
    const hooks = Object.values((item.hooks ?? {}) as Record<string, Effect[]>).flat().map(e => e.damageType);
    const m = (item.modifiers ?? {}) as { resistances?: Row; resist?: Row };
    return [...new Set([...hooks, ...Object.keys(m.resistances ?? {}), ...Object.keys(m.resist ?? {})]
      .flatMap(t => this.energy(t, energies) ?? []))];
  }
  static members(cycle: Cycle): [string, string[]][] {
    return Object.entries(cycle.members).map(([value, m]) => [value, m === null ? [] : [m].flat()]);
  }
  // Where the catalog puts a member on its cycle's axis, by the cycle's rule (by); undefined where it says nothing.
  static stands(cycle: Cycle, id: string, axis: string[]): string[] | undefined {
    const row = this.catalog(cycle.of)[id], abilities = this.abilities();
    switch (cycle.by) {
      case 'resistance': return Object.keys((row?.modifiers as { resist?: Row } | undefined)?.resist ?? {});
      case 'held': return [this.school(abilities[this.spellOf(row ?? {}) ?? '']) ?? 'no spell'];
      case 'breath': return ((row?.abilities ?? []) as string[]).flatMap(a => this.effects(abilities[a]))
        .flatMap(e => this.energy(e.damageType, axis) ?? []);
      case 'affinity': return ((row?.traits ?? []) as string[]).filter(t => t.endsWith('_affinity'))
        .map(t => t.replace(/_affinity$/, ''));
      case 'level': return [String((row?.spell as { level?: number } | undefined)?.level)];
      case 'face': return [String((this.json('data', 'arcana', 'faces.json').major as { n: number; name: string }[])
        .find(f => f.name === row?.name)?.n)];
      default: return undefined;
    }
  }
  // What is wrong with the file, read against the catalog: nothing, where it is honest.
  static problems(file = this.file()): string[] {
    return [...Object.entries(file.cycles).flatMap(([id, c]) => this.wrong(file, c).map(p => `${id}: ${p}`)),
      ...this.stale(file)];
  }
  private static wrong(file: CyclesFile, c: Cycle): string[] {
    const axis = file.axes[c.axis], catalog = this.catalog(c.of), out: string[] = [];
    if (!axis) { return [`no axis ${c.axis}`]; }
    const all = [...this.members(c).flatMap(([, ids]) => ids), ...Object.keys(c.beside ?? {})];
    out.push(...all.filter(id => !catalog[id]).map(id => `${id} is no ${c.of} of the catalog`));
    out.push(...all.filter((id, i) => all.indexOf(id) !== i).map(id => `${id} stands twice`));
    out.push(...axis.filter(v => !(v in c.members)).map(v => `says nothing of ${v}`));
    out.push(...Object.keys(c.members).filter(v => !axis.includes(v)).map(v => `${v} is not on the axis ${c.axis}`));
    for (const [value, ids] of this.members(c)) {
      const hole = c.holes?.[value] ?? c.holes?.['*'];
      if (!ids.length && !this.said(hole)) { out.push(`${value} is empty, and not said to be a gap or an exclusion`); }
      if (ids.length && c.holes?.[value]) { out.push(`${value} is said to be a hole and has ${ids.join(', ')}`); }
      out.push(...ids.filter(id => catalog[id] && this.stands(c, id, axis)?.includes(value) === false).map(id =>
        `${id} stands at ${value}, and the catalog puts it at ${this.stands(c, id, axis)!.join(', ') || 'nothing'}`));
    }
    return [...out, ...this.graded(c, catalog)];
  }
  // A cycle by worth (grades): each member worth more than the one before it.
  private static graded(c: Cycle, catalog: Record<string, Row>): string[] {
    if (c.by !== 'worth') { return []; }
    const worth = this.members(c).flatMap(([, ids]) => ids).map(id => Number(catalog[id]?.value ?? 0));
    return worth.some((w, i) => i > 0 && w <= worth[i - 1]!) ? ['its grades do not rise in worth'] : [];
  }
  private static said(hole: Hole | undefined): boolean {
    return !!hole && [hole.gap, hole.excluded].filter(w => w?.trim()).length === 1;
  }
  // The grid's statements against the grid: each empty cell said, by its own line or its row's; no line for a cell
  // that is filled, or for one that is no cell.
  private static stale(file: CyclesFile): string[] {
    const grid = this.grid(file), out: string[] = [];
    for (const [key, hole] of Object.entries(file.grid.holes)) {
      const [kind, axis, value] = key.split('/') as [string, string, string?];
      if (!this.said(hole)) { out.push(`grid ${key}: says neither a gap nor an exclusion, or both`); }
      const row = grid[kind]?.[axis], cell = value ? row?.[value] : undefined;
      if (!row || (value && !cell)) { out.push(`grid ${key}: no such cell`); continue; }
      if (cell?.length) { out.push(`grid ${key}: said to be empty, and holds ${cell.join(', ')}`); }
    }
    return [...out, ...this.empty(file, grid).filter(e => !e.hole).map(e => `grid ${e.key}: empty, and not said`)];
  }
  static empty(file = this.file(), grid = this.grid(file)): { key: string; hole?: Hole }[] {
    return file.grid.kinds.flatMap(kind => file.grid.axes.flatMap(axis => file.axes[axis]!
      .filter(value => !grid[kind]![axis]![value]!.length).map(value => {
        const hole = file.grid.holes[`${kind}/${axis}/${value}`] ?? file.grid.holes[`${kind}/${axis}`];
        return { key: `${kind}/${axis}/${value}`, ...hole ? { hole } : {} };
      })));
  }
  // What kind of thing of the grid a thing of the catalog is: a staff, a ring, a wand (charged, and no arm thrown:
  // a brace of javelins is spent as a wand is and is none), a blade (any other weapon of power).
  static kindOf(item: Row): string | undefined {
    const weapon = item.weapon as { kind?: string } | undefined;
    return weapon?.kind === 'staff' ? 'staff' : item.slot === 'ring' ? 'ring' : item.charges && !/javelin/i.test(String(item.name)) ? 'wand'
      : weapon && (item.hooks || item.grants) ? 'blade' : undefined;
  }
  // Kind by axis, from the catalog alone: each cell the things of that kind the catalog puts at that value.
  static grid(file = this.file()): Grid {
    const grid: Grid = Object.fromEntries(file.grid.kinds.map(k => [k, Object.fromEntries(file.grid.axes.map(a =>
      [a, Object.fromEntries(file.axes[a]!.map(v => [v, [] as string[]]))]))]));
    const abilities = this.abilities(), energies = file.axes.energy!;
    for (const [id, item] of Object.entries(this.items())) {
      const kind = this.kindOf(item), spell = abilities[this.spellOf(item) ?? ''];
      this.put(grid[kind ?? '']?.school, [this.school(spell)], id);
      this.put(grid[kind ?? '']?.energy, [...this.energiesOf(item, energies),
        ...kind === 'wand' ? this.dealt(spell, energies) : []], id);
    }
    for (const [id, a] of Object.entries(abilities).filter(([, a]) => a.kind === 'spell')) {
      this.put(grid.spell?.school, [this.school(a)], id);
      this.put(grid.spell?.energy, this.dealt(a, energies), id);
    }
    for (const [id, v] of Object.entries(this.variations())) {
      const breath = ((v.abilities ?? []) as string[]).flatMap(a => this.dealt(abilities[a], energies));
      this.put(grid.creature?.energy, breath, id);
    }
    return grid;
  }
  // The energies an ability deals.
  private static dealt(ability: Row | undefined, energies: string[]): string[] {
    return this.effects(ability).flatMap(e => this.energy(e.damageType, energies) ?? []);
  }
  private static put(row: Record<string, string[]> | undefined, values: (string | undefined)[], id: string) {
    for (const value of values) {
      const cell = row?.[value ?? ''];
      if (cell && !cell.includes(id)) { cell.push(id); }
    }
  }
  private static why(hole: Hole | undefined): string {
    return hole?.gap ? `gap: ${hole.gap}` : hole?.excluded ? `excluded: ${hole.excluded}` : 'not said';
  }
  static cycleReport(id: string, c: Cycle, file: CyclesFile): string[] {
    const filled = this.members(c).filter(([, ids]) => ids.length).length, catalog = this.catalog(c.of);
    const wide = Math.max(...Object.keys(c.members).map(v => v.length));
    return [`${c.name} [${id}]: ${c.kind} by ${c.axis}, ${filled} of ${file.axes[c.axis]!.length}`,
      ...this.members(c).map(([value, ids]) => `  ${value.padEnd(wide)}  ${ids.length
        ? ids.map(m => this.told(c, m, catalog)).join(', ') : `· ${this.why(c.holes?.[value] ?? c.holes?.['*'])}`}`),
      ...Object.entries(c.beside ?? {}).map(([m, why]) => `  beside: ${this.told(c, m, catalog)}: ${why}`)];
  }
  // A member as the report names it: with the spell it holds, where its cycle stands by that.
  private static told(c: Cycle, member: string, catalog: Record<string, Row>): string {
    return c.by === 'held' ? `${member} (${this.spellOf(catalog[member] ?? {}) ?? 'holds nothing'})` : member;
  }
  static gridReport(file: CyclesFile): string[] {
    const grid = this.grid(file), empty = this.empty(file, grid), out: string[] = [];
    for (const axis of file.grid.axes) {
      const values = file.axes[axis]!, wide = Math.max(...values.map(v => v.length), 5) + 1;
      out.push(`${axis.padEnd(9)}${values.map(v => v.padStart(wide)).join('')}`);
      out.push(...file.grid.kinds.map(kind => `${kind.padEnd(9)}${values.map(v =>
        String(grid[kind]![axis]![v]!.length || '·').padStart(wide)).join('')}`));
    }
    const gaps = empty.filter(e => e.hole?.gap), cells = file.grid.kinds.length
      * file.grid.axes.reduce((n, a) => n + file.axes[a]!.length, 0);
    // The queue: each gap once, with the cells it is said of.
    const queue = new Map<string, string[]>();
    for (const e of gaps) { queue.set(e.hole!.gap!, [...queue.get(e.hole!.gap!) ?? [], e.key]); }
    return [...out, `${cells - empty.length} of ${cells} cells hold something; ${gaps.length} gaps, `
      + `${empty.filter(e => e.hole?.excluded).length} excluded`, 'the queue (gaps):',
    ...[...queue].map(([why, keys]) => `  ${keys[0]!.split('/').slice(0, 2).join(' by ')}: `
      + `${keys.map(k => k.split('/')[2]).join(', ')}\n    ${why}`)];
  }
  static report(args: string[]): string {
    const file = this.file(), only = args.includes('--cycle') ? args[args.indexOf('--cycle') + 1] : undefined;
    const cycles = Object.entries(file.cycles).filter(([id]) => !only || id === only)
      .flatMap(([id, c]) => [...this.cycleReport(id, c, file), '']);
    const problems = this.problems(file);
    return [...args.includes('--grid') ? [] : cycles, ...only ? [] : this.gridReport(file),
      ...problems.length ? ['', 'PROBLEMS', ...problems.map(p => `  ${p}`)] : []].join('\n');
  }
}

if (import.meta.main) { console.log(ContentCycles.report(process.argv.slice(2))); }

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import type { Finding } from './kyr-lint';

// A Deem creature table names the base kind and the overlay laid over it, never a compound kind (OR-158, the owner,
// 20 November: a skeletal dog is a canid with the undead aspect, a frost wolf the wolf with the winter variant). A
// compound kind is a name the catalog resolves to a base and its variations (data/catalog/aliases.json's species:
// bone_hound to hound/skeletal); a table says the base and the overlay itself, as the catalog writes a composed kind
// (hound/skeletal: Kyr's `Species hound. Variant skeletal.`, see SpeciesWords), and the overlay a country adds by its
// habitat and climate is chosen at generation (RegionEcology.varied, CreatureVariants.fitting). Read where generation
// names a creature: every `species` in data/generation and data/situations (a deep's dwellers, elites and keeper), the
// rows of the tables drawn as creatures (ecology's denBeast by its rows' `_key`, a den's denSpecies by its values and
// denRole by its groups), and a generation template's `Species` (a work's or an undertown's); a table drawn as words
// (wildSign's stag, an inn's stag's head) is prose, not a kind.
// The uses found when the lint was written were a baseline that only shrank (doc/architecture/mission-22/
// compound-kinds-baseline.json, 43 of 19 kinds); since 29 November it is empty, and any use is an error, as is an
// entry put back in it whose use is gone.
export interface CompoundUse { where: string; kind: string }
type Read = 'key' | 'values' | 'groups';
export class CompoundKindLint {
  private static readonly roots = ['data/generation', 'data/situations'];
  // The tables whose rows are creatures, by file and table, and how a row names its kind: by its `_key`, by its value,
  // or by the group it is in.
  private static readonly creatureTables: Record<string, Record<string, Read>> = {
    'generation/tables/ecology.json': { denBeast: 'key' },
    'situations/den/tables.json': { denSpecies: 'values', denRole: 'groups' } };
  static compound(root: string): Set<string> {
    const aliases = JSON.parse(readFileSync(join(root, 'data/catalog/aliases.json'), 'utf8')) as {
      species: Record<string, string> };
    return new Set(Object.entries(aliases.species).filter(([, to]) => to.includes('/')).map(([name]) => name));
  }
  // Each place generation names a compound kind, as `<file> <part>: <kind>` (one for each use).
  static uses(root: string): CompoundUse[] {
    const compound = this.compound(root), data = join(root, 'data'), out: CompoundUse[] = [];
    for (const dir of this.roots.map(r => join(root, r))) {
      for (const file of this.files(dir, '.kyrt')) {
        const species = readFileSync(file, 'utf8').matchAll(/\bSpecies ([a-z_]+)\b/g);
        const where = relative(data, file);
        out.push(...[...species].filter(m => compound.has(m[1]!)).map(m => ({ where, kind: m[1]! })));
      }
      for (const file of this.files(dir, '.json')) {
        const name = relative(data, file), json = JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown>;
        for (const [part, value] of Object.entries(json)) {
          for (const kind of this.named(value, this.creatureTables[name]?.[part])) {
            if (compound.has(kind)) { out.push({ where: `${name} ${part}`, kind }); }
          }
        }
      }
    }
    return out.sort((a, b) => `${a.where} ${a.kind}`.localeCompare(`${b.where} ${b.kind}`));
  }
  static readonly baseline = 'doc/architecture/mission-22/compound-kinds-baseline.json';
  static findings(uses: CompoundUse[], known: string[] = []): Finding[] {
    const left = [...known], out: Finding[] = [];
    for (const use of uses) {
      const said = `${use.where}: ${use.kind}`, i = left.indexOf(said);
      if (i >= 0) { left.splice(i, 1); continue; }
      out.push(this.finding(`${said} names a compound kind: name the base kind and its overlay (as the catalog`
        + ' composes it), and let generation choose what the country adds (OR-158)'));
    }
    return [...out, ...left.map(said => this.finding(`${said} is in ${this.baseline} but no longer used: take it out`
      + ' of the baseline'))];
  }
  static run(root: string): Finding[] {
    const known = existsSync(join(root, this.baseline))
      ? JSON.parse(readFileSync(join(root, this.baseline), 'utf8')) as string[] : [];
    return this.findings(this.uses(root), known);
  }
  private static finding(message: string): Finding {
    return { level: 'error', check: 'compound-kind', where: 'data', message };
  }
  // The kinds a part names: every `species`, and a creature table's rows as it names them.
  private static named(value: unknown, read?: Read): string[] {
    if (read === 'groups' || read === 'values') {
      const groups = (value as { groups?: Record<string, unknown[]> }).groups ?? {};
      return read === 'groups' ? Object.keys(groups) : Object.values(groups).flat().flatMap(v => this.value(v));
    }
    if (Array.isArray(value)) { return value.flatMap(v => this.named(v, read)); }
    if (!value || typeof value !== 'object') { return []; }
    return Object.entries(value).flatMap(([k, v]) => (k === 'species' || (read === 'key' && k === '_key'))
      && typeof v === 'string' ? [v] : this.named(v, read));
  }
  // A row's value: itself, or a weighted row's `__value`.
  private static value(v: unknown): string[] {
    if (typeof v === 'string') { return [v]; }
    const weighted = (v as { __value?: unknown } | null)?.__value;
    return typeof weighted === 'string' ? [weighted] : [];
  }
  private static files(dir: string, ext: string): string[] {
    return readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? this.files(join(dir, e.name), ext)
      : e.name.endsWith(ext) ? [join(dir, e.name)] : []).sort();
  }
}

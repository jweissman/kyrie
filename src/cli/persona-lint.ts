import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { DeclaredLines, ModuleParser, PersonaBinding, PersonaScript, SceneModules, SceneScript, SymbolTable,
  type LoweredScene, type PersonaHost, type SymbolSource, type VocabularyContext } from 'kyr-lang';
import { RuntimeCapabilities } from '../campaign/runtime-capabilities';
import type { Finding } from './kyr-lint';
import { Checks } from '../rules/checks';
import { StockOpenings } from '../world/stock-openings';

// Every script (a .scene, and a person's own file, .persona: OR-7445, OR-7448) bound as `bin/kyrie lint` reads it:
// its folder's module (the files its manifest names, in order, each script as the Kyr it lowers to, the persona among
// them), the shared rules and the canon the manifest names read into one symbol table, and every name a script
// writes that binds to nothing, or to two, said at its line and column (PersonaBinding). The shared rules are every
// rule file (the `world` a module installs); the host gives what lies above the language: the runtime's calls and
// the paintings' ids. A people or calling the cast refuses as the module loads (Content), so it is not read here
// (Canon is read only in the setting: test/small/canon-reads).
export class PersonaLint {
  static readonly root = resolve(import.meta.dir, '../..');
  private static rules?: SymbolSource[];
  private static host?: PersonaHost;
  static findings(lowered: readonly LoweredScene[], texts: readonly { file: string; text: string }[],
    context: VocabularyContext): Finding[] {
    if (!lowered.length) { return []; }
    const dir = dirname(lowered[0]!.file), mine = new Map(lowered.map(m => [resolve(m.file), m]));
    // The canon first, into the same vocabulary: a module's Kyr may hold a kind of the canon's (gosses-company's
    // voices: Imbar's lamplighter_seal), and would not parse before it.
    const shared = [...this.shared(context), ...this.canon(dir, context), ...this.opening(dir, context)];
    // A file of the folder that does not read is the fault said, at its own line: the names it declares are not then
    // unknown to the scripts, only unread (OR-8053).
    const unread: Finding[] = [];
    const files = this.sources(dir).flatMap(file => {
      // A lowering read in its Kyr twin (DeclaredLines.text), whose every call has its span to bind it by.
      const lowered = mine.get(resolve(file))?.kyr;
      const kyr = lowered !== undefined ? DeclaredLines.text(lowered)
        : SceneModules.is(file) ? undefined : this.filled(dir, readFileSync(file, 'utf8'));
      if (kyr === undefined) { return []; }
      const own = mine.get(resolve(file));
      try {
        const module = ModuleParser.parseWithin(context, kyr);
        return [{ file: own?.file ?? file, module, ...own ? { lowered: own.map } : {} }];
      } catch (e) {
        // (A script's own faults are said as it is lowered.)
        if (!own) { unread.push(this.unread(file, (e as Error).message)); }
        return [];
      }
    });
    if (unread.length) { return unread; }
    const table = SymbolTable.of(context, { shared, modules: [{ id: dir, files }] });
    return lowered.flatMap(m => {
      const text = texts.find(t => t.file === m.file)?.text ?? readFileSync(m.file, 'utf8');
      const written = PersonaScript.is(m.file) ? SceneScript.read(text, m.file).persona?.written ?? [] : [];
      return PersonaBinding.unbound({ table, unit: dir, lowered: m, text, written, host: this.given() })
        .map(u => ({ level: 'error' as const, check: 'script bind', where: `${this.shown(u.file)}:${u.line}:${u.column}`,
          message: u.message }));
    });
  }
  // A stock opening's folder (data/openings/<id>, its opening.json) is a template the world fills: its company, rooms
  // and binds are what the region gives it (StockOpenings.write: their roles), and its gear's slots ({held},
  // {held_lying}) are filled empty, as a life with nothing taken from it, its reason ({reason}) the default one.
  private static opening(dir: string, context: VocabularyContext): SymbolSource[] {
    const manifest = join(dir, 'opening.json');
    if (!existsSync(manifest)) { return []; }
    const m = JSON.parse(readFileSync(manifest, 'utf8')) as { rooms?: { id: string }[];
      binds?: Record<string, { type: string }> };
    const given = [['party', 'group'], ...(m.rooms ?? []).map(r => [r.id, 'place']),
      ...Object.entries(m.binds ?? {}).map(([n, b]) => [n, b.type])];
    const kyr = `Module given "given" {\n${given.map(([id, type]) => `  Entity ${id}: ${type} "${id}".`).join('\n')}\n}`;
    return [{ file: manifest, module: ModuleParser.parseWithin(context, kyr) }];
  }
  static filled(dir: string, kyr: string): string {
    return existsSync(join(dir, 'opening.json'))
      ? kyr.replace(/^ *\{held\}\n/m, '').replace(/\{held_lying\}/g, 'false')
        .replace(/\{reason\}/g, StockOpenings.reason(kyr, undefined)) : kyr;
  }
  private static unread(file: string, said: string): Finding {
    const at = /Line (\d+), col (\d+):/.exec(said), wanted = /\n(Expected [\s\S]*)$/.exec(said)?.[1];
    return { level: 'error', check: 'script beside', where: this.shown(file) + (at ? `:${at[1]}:${at[2]}` : ''),
      message: `${(wanted ?? said).slice(0, 200)} (the names it declares are not judged in the scripts until it reads)` };
  }
  // The module's files: its manifest's sources, in order, else the folder's Kyr and scripts.
  private static sources(dir: string): string[] {
    const manifest = join(dir, 'module.json');
    if (existsSync(manifest)) {
      return (JSON.parse(readFileSync(manifest, 'utf8')) as { source?: string[] }).source?.map(s => join(dir, s)) ?? [];
    }
    return readdirSync(dir).filter(f => f.endsWith('.kyr') || SceneModules.is(f)).sort().map(f => join(dir, f));
  }
  // The canon (data/imbar) where the folder's manifest names it ("canon"): its places a script may set its own within,
  // its kinds read into the vocabulary given (never kept from another's: each lint's vocabulary is its own).
  private static canon(dir: string, context: VocabularyContext): SymbolSource[] {
    // Any of its manifests (module.json; patient-star's star.json and placed.json).
    const named = readdirSync(dir).filter(f => f.endsWith('.json')).some(f => {
      const canon = (JSON.parse(readFileSync(join(dir, f), 'utf8')) as { canon?: unknown }).canon;
      return Array.isArray(canon) && canon.length > 0;
    });
    if (!named) { return []; }
    return this.read(context, 'data/imbar', (JSON.parse(readFileSync(join(this.root, 'data/imbar/module.json'),
      'utf8')) as { source: string[] }).source);
  }
  private static read(context: VocabularyContext, dir: string, files: readonly string[]): SymbolSource[] {
    return files.flatMap(f => {
      const file = `${dir}/${f}`;
      try { return [{ file, module: ModuleParser.parseWithin(context, readFileSync(join(this.root, file), 'utf8')) }]; }
      catch { return []; }
    });
  }
  private static shared(context: VocabularyContext): SymbolSource[] {
    return this.rules ??= this.read(context, 'data/rules',
      readdirSync(join(this.root, 'data/rules')).filter(f => f.endsWith('.kyr')).sort());
  }
  private static given(): PersonaHost {
    const paintings = JSON.parse(readFileSync(join(this.root, 'data/paintings/likeness.json'), 'utf8')) as { ids: string[] };
    return this.host ??= { functions: new Set(RuntimeCapabilities.signatures.map(s => s.name)),
      likeness: new Set(paintings.ids), skills: Object.keys(Checks.qualities).sort() };
  }
  private static shown(file: string): string {
    const full = resolve(file);
    return full.startsWith(`${this.root}/`) ? full.slice(this.root.length + 1) : file;
  }
}

import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { ModuleParser, PersonaBinding, PersonaScript, SceneModules, SceneScript, SymbolTable, type LoweredScene,
  type PersonaHost, type SymbolSource, type VocabularyContext } from 'kyr-lang';
import { RuntimeCapabilities } from '../campaign/runtime-capabilities';
import type { Finding } from './kyr-lint';

// A person's own file (.persona, OR-7445) bound as `bin/kyrie lint` reads it: its folder's module (the files its
// manifest names, in order, each script as the Kyr it lowers to, the persona among them) and the shared rules read
// into one symbol table, and every name the persona writes that binds to nothing, or to two, said at its line and
// column (PersonaBinding). The shared rules are every rule file (the `world` a module installs); the host gives what
// lies above the language: the runtime's calls and the paintings' ids. A people or calling the cast refuses as the
// module loads (Content), so it is not read here (Canon is read only in the setting: test/small/canon-reads).
export class PersonaLint {
  static readonly root = resolve(import.meta.dir, '../..');
  private static rules?: SymbolSource[];
  private static host?: PersonaHost;
  static findings(lowered: readonly LoweredScene[], texts: readonly { file: string; text: string }[],
    context: VocabularyContext): Finding[] {
    const personas = lowered.filter(m => PersonaScript.is(m.file));
    if (!personas.length) { return []; }
    const dir = dirname(personas[0]!.file), mine = new Map(lowered.map(m => [resolve(m.file), m]));
    const files = this.sources(dir).flatMap(file => {
      const kyr = mine.get(resolve(file))?.kyr ?? (SceneModules.is(file) ? undefined : readFileSync(file, 'utf8'));
      if (kyr === undefined) { return []; }
      try { return [{ file: mine.get(resolve(file))?.file ?? file, module: ModuleParser.parseWithin(context, kyr) }]; }
      catch { return []; }
    });
    const table = SymbolTable.of(context, { shared: this.shared(context), modules: [{ id: dir, files }] });
    return personas.flatMap(m => {
      const text = texts.find(t => t.file === m.file)?.text ?? readFileSync(m.file, 'utf8');
      const written = SceneScript.read(text, m.file).persona?.written ?? [];
      return PersonaBinding.unbound({ table, unit: dir, lowered: m, text, written, host: this.given() })
        .map(u => ({ level: 'error' as const, check: 'script bind', where: `${this.shown(u.file)}:${u.line}:${u.column}`,
          message: u.message }));
    });
  }
  // The module's files: its manifest's sources, in order, else the folder's Kyr and scripts.
  private static sources(dir: string): string[] {
    const manifest = join(dir, 'module.json');
    if (existsSync(manifest)) {
      return (JSON.parse(readFileSync(manifest, 'utf8')) as { source?: string[] }).source?.map(s => join(dir, s)) ?? [];
    }
    return readdirSync(dir).filter(f => f.endsWith('.kyr') || SceneModules.is(f)).sort().map(f => join(dir, f));
  }
  private static shared(context: VocabularyContext): SymbolSource[] {
    return this.rules ??= readdirSync(join(this.root, 'data/rules')).filter(f => f.endsWith('.kyr')).sort().flatMap(f => {
      const file = `data/rules/${f}`;
      try { return [{ file, module: ModuleParser.parseWithin(context, readFileSync(join(this.root, file), 'utf8')) }]; }
      catch { return []; }
    });
  }
  private static given(): PersonaHost {
    const paintings = JSON.parse(readFileSync(join(this.root, 'data/paintings/likeness.json'), 'utf8')) as { ids: string[] };
    return this.host ??= { functions: new Set(RuntimeCapabilities.signatures.map(s => s.name)),
      likeness: new Set(paintings.ids) };
  }
  private static shown(file: string): string {
    const full = resolve(file);
    return full.startsWith(`${this.root}/`) ? full.slice(this.root.length + 1) : file;
  }
}

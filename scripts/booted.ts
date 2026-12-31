import { readFileSync } from 'node:fs';
import { Glob } from 'bun';
import { ImportGraph } from './import-graph';

// Which scripts ask anything of the game, and whether they boot it first (OR-13843). bunfig.toml had booted it before
// every file run with bun, two thirds of a second to say the day by the calendar. What a boot gives is asked for at a
// few places alone (asked); a script that reaches none of them as it loads cannot tell a booted game from none.
export class Booted {
  static readonly boot = 'src/boot/preload.ts';
  // What the boot gives, and where the boot is. The texts parsed are kept on disk by it: unbooted, the census of the
  // exposition says the same and parses every scene afresh, 36 s for 5.
  static readonly asked = ['src/ports/installed.ts', 'src/ports/config.ts', 'src/campaign/head-drafts.ts',
    'src/campaign/parse-store.ts', 'src/Kyrie.ts', 'packages/kyr-lang/src/parse-cache.ts'];
  // Run by the install before there is a game to boot (scripts/build-bundles.ts), and booted in their own main.
  static readonly madeFirst = ['generation-spells', 'perk-reading', 'srd-manifest'].map(name => `scripts/${name}.ts`);
  // Brought in by scripts that have booted, each to measure a start of a game that is (load-costs, startup-bench).
  static readonly bootedFor = ['scripts/load-scales.ts', 'scripts/startup-probes.ts'];
  static files(): string[] { return [...new Glob('scripts/**/*.{ts,tsx}').scanSync('.')].sort(); }
  // The programs kept beside the specs, each a walk in a process of its own.
  static beside(): string[] {
    return [...new Glob('test/support/**/*.ts').scanSync('.')]
      .filter(file => /^#!|^if \(import\.meta\.main/m.test(readFileSync(file, 'utf8')));
  }
  // What it loads as it starts: its imports, and theirs, but none brought in later by import().
  static loads(file: string, seen = new Set<string>([file])): Set<string> {
    const next = [file];
    for (let at = next.pop(); at; at = next.pop()) {
      for (const dep of ImportGraph.atOnce(at)) { if (!seen.has(dep)) { seen.add(dep); next.push(dep); } }
    }
    return seen;
  }
  static asks(file: string): boolean {
    const loads = this.loads(file);
    return this.asked.some(port => loads.has(port));
  }
  // A script that is run: it has a main or an exit of its own, or nothing imports it.
  static run(files = this.files()): string[] {
    const imported = new Set(files.flatMap(file => ImportGraph.deps(file)));
    return files.filter(file => !imported.has(file) || this.main.test(readFileSync(file, 'utf8')));
  }
  private static readonly main = /import\.meta\.main|process\.exit(Code)?\b/;
  // Those that ask of a game they have not booted first.
  static unbooted(files = this.files()): string[] {
    return [...this.run(files), ...this.beside()]
      .filter(file => !this.first(file) && !this.madeFirst.includes(file) && this.asks(file));
  }
  private static first(file: string): boolean { return ImportGraph.atOnce(file)[0] === this.boot; }
  // What the install brings in before the boot, and would boot a game whose files it has not made yet.
  static tooSoon(): string[] {
    const made = ImportGraph.deps('scripts/build-bundles.ts');
    return made.slice(0, made.indexOf(this.boot)).filter(file => this.loads(file).has(this.boot));
  }
  // Those that bring in later what asks of the game, and have booted it nowhere.
  static later(files = this.files()): string[] {
    return files.filter(file => {
      const at = ImportGraph.atOnce(file), later = ImportGraph.deps(file).filter(dep => !at.includes(dep));
      if (this.bootedFor.includes(file) || ImportGraph.deps(file).includes(this.boot)) { return false; }
      return later.some(dep => !this.first(dep) && !this.madeFirst.includes(dep) && this.asks(dep)) && !this.asks(file);
    });
  }
}

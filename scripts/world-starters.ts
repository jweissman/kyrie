#!/usr/bin/env bun
// The spec files that start a whole world (OR-7494; the owner, 4 December: "why so many tests would need the full power
// of the campaign"): a file draws a country or composes a world when its own text calls one of the world's starters,
// or calls a helper of test/support that does (`Glanced.country`, not `Glanced.of`), followed through the helpers'
// own calls. A keyword reading of the source, as scripts/spec-audit.ts's: a count to be held to fall
// (test/small/world-starters.test.ts), not a verdict on any one file.
//   bun scripts/world-starters.ts [--list]
import { Glob } from 'bun';
import { readFileSync } from 'node:fs';

export class WorldStarters {
  static readonly starters = new RegExp([/DrawnWorld\.start\(|WorldAssembler\.assemble\(|Kept\.drawn\(/,
    /handle\(\{ kind: '(?:begin|set-out|resume)'|'--world'|'data\/[^']*campaign\.json'/,
    /\.start\(\s*\w+\.path\b|QuantityStaging\.(?!buy\(|enlist\()|MarkedLeft\.measure\(|import \{ campaign \} from/,
    // (What the careful player buys and whom it takes on, asked of a world already begun, begins none: OR-12264.)
    // A world begun by the automated player or by an adventure's reach walk (OR-9565: five files had gone uncounted).
    /AutoplayRun\.run\(|ReachTool\.run\(/]
    .map(r => r.source).join('|'));
  private calls?: RegExp;
  // The `Class.method` of test/support whose bodies start a whole world, to a fixed point over their calls.
  private starting(): RegExp {
    if (this.calls) { return this.calls; }
    const methods: { name: string; body: string }[] = [];
    for (const file of new Glob('test/support/**/*.ts').scanSync('.')) {
      // Its code, not its comments (as a spec's own text is read, `starts`): HoweAlone's note of the drawn country's
      // `Howe.town` had counted every spec on the howe's own module as starting a world (OR-9510).
      methods.push(...WorldStarters.methods(readFileSync(file, 'utf8').replace(/^\s*\/\/.*$/gm, '')));
    }
    const found = new Set<string>();
    for (let grew = true; grew;) {
      grew = false;
      const known = this.pattern(found);
      for (const m of methods) {
        const starts = WorldStarters.starters.test(m.body) || !!known?.test(m.body);
        if (!found.has(m.name) && starts) { found.add(m.name); grew = true; }
      }
    }
    this.calls = this.pattern(found) ?? /$^/;
    return this.calls;
  }
  // A helper file's methods, each `Class.method` with its body, by a reading of its lines.
  static methods(text: string): { name: string; body: string }[] {
    const out: { name: string; body: string }[] = [];
    let cls = '', name = '', body: string[] = [];
    for (const line of text.split('\n')) {
      const c = /^export (?:abstract )?class (\w+)/.exec(line);
      const m = /^ {2}(?:private |readonly )?(?:static )?(?:async )?(\w+)\s*[(<=]/.exec(line);
      if (c || m) {
        if (cls && name) { out.push({ name: `${cls}.${name}`, body: body.join('\n') }); }
        if (c) { cls = c[1]!; name = ''; body = []; } else { name = m![1]!; body = [line]; }
      } else { body.push(line); }
    }
    if (cls && name) { out.push({ name: `${cls}.${name}`, body: body.join('\n') }); }
    return out;
  }
  private pattern(names: Set<string>): RegExp | undefined {
    return names.size ? new RegExp(`\\b(?:${[...names].map(n => n.replace('.', '\\.')).join('|')})\\b`) : undefined;
  }
  starts(file: string): boolean {
    const text = readFileSync(file, 'utf8').replace(/^\s*\/\/.*$/gm, '');
    return WorldStarters.starters.test(text) || this.starting().test(text);
  }
  static specs(): string[] {
    return [...new Glob('test/**/*.test.ts').scanSync('.'), ...new Glob('packages/*/test/**/*.test.ts').scanSync('.')]
      .filter(s => !s.startsWith('test/support/')).sort();
  }
  static list(): string[] { const w = new WorldStarters(); return this.specs().filter(s => w.starts(s)); }
  static main(args: string[]): number {
    const list = this.list();
    if (args.includes('--list')) { console.log(list.join('\n')); }
    console.log(`${list.length} of ${this.specs().length} spec files start a whole world`);
    return 0;
  }
}
if (import.meta.main) { process.exit(WorldStarters.main(process.argv.slice(2))); }

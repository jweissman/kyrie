import { readFileSync } from 'node:fs';

// What a change to the game's data names, and the specs that name it (OR-14222). A spec that says what a spell, a thing
// or a place is reads none of the data's files by name, and no import shows it: a file that gave every spell its reach
// broke thirty tests on 31 December, and the specs nearest the change by what they import held none of them.
export class ChangedNames {
  // A name that more than this share of the specs say is a word of theirs ("mage", "warrior"), and tells of nothing.
  static readonly few = 0.02;
  // The ids on the lines a diff takes out or puts in: as JSON has them, between quotes; as Kyr has them, after the word
  // that declares them (Spell shatter "…"), and where a line begins (shatter: …).
  private static readonly declared =
    /"([a-z][a-z0-9_]{3,})"|\b[A-Z][a-z]+ ([a-z][a-z0-9_]{3,})\b|^\s*([a-z][a-z0-9_]{3,}):/g;
  static of(diff: string): Set<string> {
    const lines = diff.split('\n').filter(line => /^[-+](?![-+]{2} )/.test(line)).map(line => line.slice(1));
    return new Set(lines.flatMap(line => [...line.matchAll(this.declared)].map(m => m[1] ?? m[2] ?? m[3]!)));
  }
  // The ids a spec's text says between quotes, or as a part of a command (go(t__gate,t__mill)), a module's own without
  // its prefix.
  static said(text: string): Set<string> {
    return new Set([...text.matchAll(/(?<=['"`/(,])[a-z][a-z0-9_]{3,}(?=['"`/),])/g)].map(m => m[0].split('__').at(-1)!));
  }
  static namers(names: ReadonlySet<string>, specs: readonly string[], read = ChangedNames.text): string[] {
    if (!names.size) { return []; }
    const said = specs.map(spec => [...this.said(read(spec))].filter(id => names.has(id)));
    const many = new Map<string, number>();
    for (const id of said.flat()) { many.set(id, (many.get(id) ?? 0) + 1); }
    const most = Math.max(3, specs.length * this.few);
    return specs.filter((_, i) => said[i]!.some(id => many.get(id)! <= most));
  }
  private static text(this: void, spec: string): string { return readFileSync(spec, 'utf8'); }
}

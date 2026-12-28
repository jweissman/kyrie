import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// Every aim written in the data whose end the page cannot tell (OR-13180), read from its source: one with no `until`,
// whose condition denies nothing, or more than one thing, so that which of its parts it is for only its author can say
// (KyrObjectives.denied). Followed and gone, it is "over", whatever the company did. Run by hand, it lists them.
export interface Untold { file: string; id: string; when: string }
export class EndsTold {
  private static readonly aim = /\bObjective\s+(\S+)\s+when\s+([^"]*?)\s*"/g;
  static under(...roots: string[]): Untold[] {
    return roots.flatMap(root => readdirSync(root, { recursive: true, encoding: 'utf8' }).sort()
      .filter(f => /\.kyrt?$/.test(f)).flatMap(f => this.of(join(root, f))));
  }
  private static of(file: string): Untold[] {
    return [...readFileSync(file, 'utf8').matchAll(this.aim)].flatMap(([, id, said]) => {
      const [when, until] = said!.split(/\s+toward\s+/)[0]!.split(/\s+until\s+/);
      return until !== undefined || this.denies(when!) === 1 ? [] : [{ file, id: id!, when: when! }];
    });
  }
  // How many of the parts a condition is made of, one and another, it denies.
  private static denies(when: string): number {
    let depth = 0;
    const parts = [''];
    for (const word of when.split(/(\s+|[()])/).filter(Boolean)) {
      depth += word === '(' ? 1 : word === ')' ? -1 : 0;
      if (depth === 0 && word === 'and') { parts.push(''); } else { parts[parts.length - 1] += word; }
    }
    return parts.filter(p => /^\s*not\b/.test(p)).length;
  }
}
if (import.meta.main) {
  for (const { file, id, when } of EndsTold.under(...process.argv.slice(2))) { console.log(`${file}\t${id}\t${when}`); }
}

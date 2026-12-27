import { existsSync, readdirSync, readFileSync } from 'node:fs';

// The sites of the adventures a drawn world installs that have somebody in them who is not peaceable, as they are
// written, and whether each is written as a peril.
export class AdventureGrounds {
  static readonly root = 'data/adventures';
  static all(): { id: string; peril: boolean }[] {
    return readdirSync(this.root).filter(d => existsSync(`${this.root}/${d}/placed.kyr`)).flatMap(d => this.of(d));
  }
  private static of(id: string): { id: string; peril: boolean }[] {
    const dir = `${this.root}/${id}`, text = readdirSync(dir).filter(f => /\.(kyr|scene)$/.test(f))
      .map(f => readFileSync(`${dir}/${f}`, 'utf8')).join('\n');
    const sites = new Set([...text.matchAll(/Place (\w+) "[^"]*" is site/g)].map(m => m[1]!));
    const within = new Map([...text.matchAll(/Place (\w+) "[^"]*" is [\w ]*?within (\w+)/g)].map(m => [m[1]!, m[2]!]));
    const people = [...text.matchAll(/^ *Person \w+ "[^"]*" at (\w+) \{([^\n]*(?:\n {4}[^\n]*)*)/gm),
      ...text.matchAll(/^PERSON \w+: [^\n]*? at (\w+)\n([\s\S]*?)(?=^---|^PERSON)/gm)];
    const grounds = people.filter(m => !/\bPeaceable\b/.test(m[2]!)).flatMap(m => {
      let at: string | undefined = /Lair (\w+)/.exec(m[2]!)?.[1] ?? m[1]!;
      while (at && !sites.has(at)) { at = within.get(at); }
      return at ? [at] : [];
    });
    return [...new Set(grounds)].map(g => ({ id: `${id}/${g}`, peril: text.includes(`Assert peril(${g})`) }));
  }
}

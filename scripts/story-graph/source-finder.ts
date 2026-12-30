import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

interface Declared { file: string; line: number; like: RegExp; literal: number }

// Where a declaration of a composed world is likely written: the file and line under data/ that declares its name, or
// the template whose name with its blanks filled is it ({id}_sign). A likeness of names and no more, as a composed
// module keeps no word of where each came from: the longest one said, one in its module's own directory first.
export class SourceFinder {
  private static readonly heads = new RegExp('^\\s*(?:Thing|Observe|Rule|Event|Action|Topic|Discovery|Knowledge|Objective|Place|'
    + 'Group|Person|Entity|Item|Passage|Change|Ask|Hazard|Milestone|Room|Way|Fact)\\s+(?:<[^>]*>\\s*)?([\\w{}]*\\w[\\w{}]*)');
  // As a scene file says it: a choice's [id …], or an aim's own line (season_pole: …).
  private static readonly scenes = /\[id (\w+)\]|^(?:THING |PERSON |PLACE |EVENT |RULE )?(\w+)(?=: | when )/;
  private declared?: Declared[];
  constructor(private readonly root = 'data') {}
  of(id: string): string | undefined {
    const [module, ...rest] = id.replace(/^line:/, '').replace(/#.*$/, '').split('__');
    const name = rest.join('__'), near = module!.replace(/[A-Z].*$/, '').toLowerCase();
    if (!name) { return undefined; }
    const found = this.all().filter(d => d.like.test(name)).map(d => ({ d,
      worth: d.literal + (d.file.toLowerCase().includes(near === 'region' ? 'generation' : near) ? 100 : 0) }))
      .sort((a, b) => b.worth - a.worth)[0]?.d;
    return found && `${found.file}:${found.line}`;
  }
  private all(): Declared[] {
    return this.declared ??= (readdirSync(this.root, { recursive: true }) as string[])
      .filter(f => /\.(kyrt?|scene)$/.test(f)).sort().flatMap(f => this.read(join(this.root, f)));
  }
  private read(file: string): Declared[] {
    return readFileSync(file, 'utf8').split('\n').flatMap((text, i) => {
      const said = file.endsWith('.scene') ? SourceFinder.scenes.exec(text) : SourceFinder.heads.exec(text);
      const name = said?.[1] ?? said?.[2], literal = name?.replace(/\{\w*\}/g, '').length ?? 0;
      return name && literal > 2 ? [{ file, line: i + 1, literal,
        like: new RegExp(`^${name.replace(/\{\w*\}/g, '\\w+')}$`) }] : [];
    });
  }
}

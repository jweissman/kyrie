import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Glob } from 'bun';
import type { Finding } from './kyr-lint';

// The sense an observation's words reach the company by, said one way (OR-3130; the senses direction, on
// axe-1129): `by <sense>` before the words it is of (`Observe drip at vault when true by sound "Water drips."`), not
// the old aspects `as sound` and `as felt`, which say how a line is perceived in the slot that says what part it plays
// in a scene. Read in every .kyr of the worlds and every template a generator fills (data/**/*.kyrt).
export class SenseLint {
  static readonly old = /^\s*Observe\s[^"\n]*\bas\s+(sound|felt)\b/;
  static run(files: readonly string[], root: string): Finding[] {
    const templates = [...new Glob('data/**/*.kyrt').scanSync(root)].map(f => join(root, f));
    return [...files, ...templates].flatMap(file => readFileSync(file, 'utf8').split('\n').flatMap((line, i) => {
      const m = this.old.exec(line);
      return m ? [{ level: 'error' as const, check: 'sense', where: `${file.slice(root.length + 1)}:${i + 1}`,
        message: `told \`as ${m[1]}\`: say how it reaches the company before its words, \`when … by `
          + `${m[1] === 'sound' ? 'sound' : 'touch'} "…"\`` }] : [];
    }));
  }
}

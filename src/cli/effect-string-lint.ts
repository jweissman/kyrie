import { readFileSync } from 'node:fs';
import type { Finding } from './kyr-lint';

// An act's effect written as a string in a .kyr (OR-2231; the three Kyrs' second principle, "embed by production,
// never by string"): a hazard's `means "…"` and a kind's `using "…"` are Effect Kyr, written in place in braces
// (`means { Deal (1d6) fire damage to ally unless dexterity save against (12). }`), read by Effect's own Program as the
// module is read. A string stays only in bronze: what a generator writes (src, the .kyrt templates) and the catalogs.
export class EffectStringLint {
  static readonly quoted = [/^\s*Hazard\s+[\w-]+\s+"(?:[^"\\]|\\.)*"\s+means\s+"/, /^\s*Kind\b.*\busing\s+"/];
  static run(files: readonly string[], root: string): Finding[] {
    return files.flatMap(file => this.lines(file.slice(root.length + 1), readFileSync(file, 'utf8')));
  }
  // One file's, by its text (a module as an author drafted it: ModuleLint).
  static lines(where: string, text: string): Finding[] {
    return text.split('\n').flatMap((line, i) =>
      this.quoted.some(re => re.test(line)) ? [{ level: 'error' as const, check: 'effect-string',
        where: `${where}:${i + 1}`, message: 'an effect written as a string: write it in place, '
          + '`means { … }` or `using { … }`, Effect Kyr read as the module is' }] : []);
  }
}

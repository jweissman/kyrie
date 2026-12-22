import type { BundleSource } from '../../src/campaign/bundle-source';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';

// The authored corpus with every word of it changed and nothing else (OR-9547): each letter of what stands in quotation
// marks in a Kyr file, and of what is told, said or offered in a scene or a persona, moved on by one among its kind (a
// vowel to a vowel, a capital to a capital), so that a sentence keeps its shape and says nothing; holes in braces,
// guards, links, stage directions, numbers and marks left as they are. What a game played on it does otherwise than on
// the corpus as written, it had read from words.
export class RewordedSource implements BundleSource {
  private static readonly rings = ['aeiou', 'bcdfghjklmnpqrstvwxyz'].flatMap(r => [r, r.toUpperCase()]);
  constructor(private readonly within: RegExp, private readonly base: BundleSource = NodeBundleSource.shared) {}
  resolve(relative: string, from?: string): string { return this.base.resolve(relative, from); }
  async read(path: string): Promise<string> {
    const text = await this.base.read(path);
    if (!this.within.test(path)) { return text; }
    return path.endsWith('.kyr') ? RewordedSource.words(text)
      : /\.(?:scene|persona)$/.test(path) ? RewordedSource.scene(text) : text;
  }
  static words(text: string): string {
    // A comment's quotation marks open nothing.
    return text.split('\n').map(l => /^\s*\/\//.test(l) ? l
      : l.replace(/"(?:[^"\\]|\\.)*"/g, s => RewordedSource.moved(s))).join('\n');
  }
  // A scene's, its headings, front matter and who people are apart (speakers are found by them): what a choice offers
  // after its guards, what someone says after their name, what is told between stars, and what Kyr in it quotes.
  static scene(text: string): string {
    return text.split('\n').map(l => {
      const [head, said] = (/^(> (?:\[[^\]]*\] ?)*)(.*)$/.exec(l)
        ?? /^([A-Z][A-Z' -]+(?: \([^)]*\))*\. )(.*)$/.exec(l)
        ?? /^((?:\[[^\]]*\] ?)*)(\*.*)$/.exec(l))?.slice(1) ?? [];
      if (/^[A-Z]+ [\w-]+: |^[a-z][\w ]*: |^(?:Role|Called) /.test(l)) { return l; }
      return head === undefined ? RewordedSource.words(l) : head + RewordedSource.moved(said!);
    }).join('\n');
  }
  private static moved(said: string): string {
    return said.replace(/\{[^}]*\}|\[[^\]]*\]+|\([^)]*\)|\\.|[A-Za-z]/g,
      x => x.length > 1 ? x : RewordedSource.next(x));
  }
  private static next(x: string): string {
    const ring = RewordedSource.rings.find(r => r.includes(x))!;
    return ring[(ring.indexOf(x) + 1) % ring.length]!;
  }
}

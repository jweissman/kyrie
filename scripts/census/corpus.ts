// The world's data as the content pipelines read it (item-pipeline, spell-pipeline, creature-pipeline): every file of
// data/ through which a life can come by content, read once, and the parts of each that name things as code and
// never as words in prose or speech. No world is assembled.
import { readdirSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { Texts } from '../texts';

export interface CorpusText { path: string; text: string }
export interface CorpusCall { name: string; args: string[]; path: string }
export class Corpus {
  static readonly root = resolve(import.meta.dir, '..', '..');
  // The files that name content of any kind without a life coming by it: Orsino's generated catalog, the pictures,
  // a module's own specs and the sources.
  static readonly apart = [/^catalog\/orsino\//, /^paintings\//, /\/specs\//, /^sources\//,
    // The cycles' map names its members without a life coming by them: no placing, of a thing, a spell or a kind.
    /^catalog\/cycles\.json$/];
  // A line of Kyr or a script that asks for a thing: a condition, not a placing.
  static readonly asking = /\b(?:Requires|when|unless|if|needs?|holding|carries|carrying|has|have|wields?|wearing)\b/;
  private static read?: CorpusText[];
  // Every file of data/ with code in it, read once for all the pipelines.
  static all(): CorpusText[] {
    return this.read ??= this.walk(join(this.root, 'data'), []);
  }
  private static walk(dir: string, out: CorpusText[]): CorpusText[] {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name), path = relative(join(this.root, 'data'), full);
      if (statSync(full).isDirectory()) { this.walk(full, out); continue; }
      if (!/\.(json|kyr|kyrt|scene)$/.test(name) || this.apart.some(r => r.test(path))) { continue; }
      out.push({ path, text: Texts.read(full) });
    }
    return out;
  }
  // Those files less a catalog's own, which define a kind and place none.
  static texts(own: RegExp[]): CorpusText[] { return this.all().filter(t => !own.some(r => r.test(t.path))); }
  // A line of Kyr less its quoted text and its comment.
  static kyr(line: string): string { return line.replace(/\/\/.*$/, '').replace(/"(?:[^"\\]|\\.)*"/g, '""'); }
  // The parts of a file that name things as code, not as words in prose or speech: Kyr less its quoted text and
  // comments; of JSON, each string that is an id or a Kyr statement (never a description); of a script, its conditions
  // in brackets, its facts in parentheses and its fenced Kyr. What a phrase of its glossary stands for is Kyr; the
  // phrase itself is prose, wherever it stands: `the boots are on the gate` asks for no boots.
  static code(path: string, text: string): string[] {
    if (path.endsWith('.json')) {
      return [...text.matchAll(/"((?:[^"\\]|\\.)*)"/g)].map(m => m[1]!)
        .filter(v => !/\s/.test(v) || /^(?:Give|Sells|Buys|Requires|Assert|Retract)\b|\b[a-z][A-Za-z]*\(/.test(v));
    }
    if (/\.kyrt?$/.test(path)) { return text.split('\n').map(l => this.kyr(l)); }
    const said = this.glossary(text), out = said.map(g => this.kyr(g.kyr));
    let fenced = false;
    for (const line of text.split('\n')) {
      if (/^\s*```/.test(line)) { fenced = !fenced; continue; }
      if (fenced) { out.push(this.kyr(line)); continue; }
      out.push(...[...line.matchAll(/\[([^\]]*)\]|\(([^()]*)\)/g)]
        .map(m => said.reduce((t, g) => t.replaceAll(g.phrase, ''), m[1] ?? m[2]!)));
    }
    return out;
  }
  // The phrases of a script's ## Glossary, each with the Kyr it stands for, the longest first.
  private static glossary(text: string): { phrase: string; kyr: string }[] {
    const page = /^## Glossary\n([\s\S]*?)^---$/m.exec(text)?.[1] ?? '';
    return [...page.matchAll(/^([^:\n]+): (.+)$/gm)].map(m => ({ phrase: m[1]!, kyr: m[2]! }))
      .sort((a, b) => b.phrase.length - a.phrase.length);
  }
  // Each word of code in each file, once: the files that name it, and the files in which a condition names it. A kind
  // is an argument or a value, never a relation of the same name (sallowfield's caltrops(party), a flag).
  static index(texts: CorpusText[]): { namedIn: Map<string, Set<string>>; askedIn: Map<string, Set<string>> } {
    const namedIn = new Map<string, Set<string>>(), askedIn = new Map<string, Set<string>>();
    for (const t of texts) {
      for (const line of this.code(t.path, t.text)) {
        const asks = this.asking.test(line);
        for (const m of line.matchAll(/[A-Za-z0-9_]+(?![A-Za-z0-9_(])/g)) {
          this.note(namedIn, m[0], t.path);
          if (asks) { this.note(askedIn, m[0], t.path); }
        }
      }
    }
    return { namedIn, askedIn };
  }
  static note(index: Map<string, Set<string>>, word: string, path: string) {
    if (!index.has(word)) { index.set(word, new Set()); }
    index.get(word)!.add(path);
  }
  // Every call of one of these relations in the code of these files, with its arguments: a name that is a common word
  // too (ward, charm, sleep) is told from the word by its place in a relation alone.
  static calls(texts: CorpusText[], names: readonly string[]): CorpusCall[] {
    const called = new RegExp(String.raw`\b(${names.join('|')})\(([^()]*)\)`, 'g'), out: CorpusCall[] = [];
    for (const t of texts) {
      if (!names.some(n => t.text.includes(`${n}(`))) { continue; }
      for (const line of this.code(t.path, t.text)) {
        for (const m of line.matchAll(called)) {
          out.push({ name: m[1]!, args: m[2]!.split(',').map(a => a.trim()), path: t.path });
        }
      }
    }
    return out;
  }
}

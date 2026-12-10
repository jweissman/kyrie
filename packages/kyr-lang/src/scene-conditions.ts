import { Caches } from './caches';
import type { Predicate } from './module';
import { ModuleParser } from './module-parser';

// A scene's conditions, each as an author or the dialect says it (a guard's Kyr, a glossary's words read, a page's
// flags), joined for the line that holds them all (OR-8403). Each one is read once by the grammar and kept, so the
// conditions a script says alike on many lines (`able(actor)`, `at(actor, cell)`, a page done) are not read again
// for every line that joins them: what the parser makes of the joined words, made of what it made of each.
export class SceneConditions {
  // One whose words join others with `or` outside brackets is bracketed: joined bare, `a or b and c` had read as
  // `a or (b and c)`, a choice's own conditions held only where its first did not (OR-8405).
  static join(pieces: readonly string[]): string {
    return pieces.map(p => this.shape(p).or ? `(${p})` : p).join(' and ');
  }
  // The joined conditions as the parser reads their words, `true` where there are none.
  static read(pieces: readonly string[]): Predicate {
    const all: Predicate[] = [];
    for (const piece of pieces) {
      const own = this.conjuncts(piece);
      if (!own) { return pieces.length ? ModuleParser.predicate(this.join(pieces)) : this.true(); }
      all.push(...own);
    }
    if (!all.length) { return this.true(); }
    return all.reduceRight((right, left) => ({ kind: 'and', left, right }));
  }
  // One condition, read by the grammar once a text and kept: a value is written out as it is made, never changed.
  static piece(text: string): Predicate {
    if (text === 'true') { return this.true(); }
    const kept = this.read_.get(text);
    if (kept) { return kept; }
    const read = ModuleParser.predicate(text);
    this.read_.set(text, read);
    return read;
  }
  private static readonly read_ = Caches.make<string, Predicate>({ name: 'scene conditions', layer: 'kyr',
    scope: 'process', weigh: SceneConditions.weight });
  private static weight(this: void, key: string): number { return Caches.parse(key.length); }
  private static true(): Predicate { return { kind: 'boolean', value: true }; }
  // A condition's own conjuncts, as its words join them with `and` outside brackets: its parse's first such ands
  // taken apart, the last whole (`a and (b and c)` is two). None where its words cannot be told so (a quotation, an
  // `or` the joined words would read otherwise), for the joined words to be read whole.
  private static conjuncts(text: string): Predicate[] | undefined {
    const shape = this.shape(text);
    if (shape.quoted) { return undefined; }
    let p = this.piece(text);
    if (shape.or) { return [p]; }
    const out: Predicate[] = [];
    for (let i = 0; i < shape.ands; i++) {
      if (p.kind !== 'and') { return undefined; }
      out.push(p.left); p = p.right;
    }
    return [...out, p];
  }
  // Its `and`s and whether an `or` stands outside every bracket, and whether it quotes.
  private static shape(text: string): { ands: number; or: boolean; quoted: boolean } {
    let depth = 0, ands = 0, or = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (c === '"' || c === "'") { return { ands, or, quoted: true }; }
      if (c === '(') { depth++; } else if (c === ')') { depth--; } else if (depth === 0 && c === ' ') {
        if (text.startsWith(' and ', i)) { ands++; } else if (text.startsWith(' or ', i)) { or = true; }
      }
    }
    return { ands, or, quoted: false };
  }
}

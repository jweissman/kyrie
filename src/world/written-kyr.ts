import { ModuleParser, type Module, type VocabularyContext } from 'kyr-lang';
import { ModuleSource } from './kyr-values';

// Kyr a generator has written (a work's sections, filled), read as Kyr: parsed, and asked of by what it declares,
// never searched as text. Its rooms, who is at or lairs in each and whether they are peaceable, the two ends of a
// passage. Regular expressions over the written lines ("Passage w1_in … between (\w+)") had stood in for this, and
// broke whenever a line was written otherwise (the owner, 2 November: structure read as structure). Each written
// work is parsed once, however many ask of it.
export class WrittenKyr {
  private static readonly read = new WeakMap<VocabularyContext, {
    fingerprint: string; values: WeakMap<string[], WrittenKyr>
  }>();
  static of(written: string[], vocabulary: VocabularyContext): WrittenKyr {
    let cache = this.read.get(vocabulary);
    const fingerprint = vocabulary.fingerprint();
    if (!cache || cache.fingerprint !== fingerprint) {
      cache = { fingerprint, values: new WeakMap() };
      this.read.set(vocabulary, cache);
    }
    let kept = cache.values.get(written);
    if (!kept) { kept = new WrittenKyr(written, vocabulary.fork()); cache.values.set(written, kept); }
    return kept;
  }
  // What a module's lines are read after, where only its lines are written.
  static head(id: string, name: string): string { return `Module ${id} "${name}" {`; }
  readonly module: Module;
  private constructor(written: string[], vocabulary: VocabularyContext) {
    // What it declared as values (ModuleSource) declared so, as in its region's file.
    const id = 'written', name = 'what a generator wrote', head = WrittenKyr.head(id, name);
    const { text, source } = ModuleSource.parted(id, written, head.length + 1);
    const unit = { id, name, text: [head, ...text, '}'].join('\n') };
    // Goal false is the module default. Keep line offsets even for a work made entirely of values.
    this.module = text.every(line => /^\s*(?:\/\/[^\r\n]*)?$/.test(line))
      ? ModuleParser.valuesWithin(vocabulary, unit, source.declared)
      : ModuleParser.parseWithin(vocabulary, unit.text, source.declared);
  }
  private facts(name: string): string[][] {
    return this.module.initial.flatMap(c => c.kind === 'assert' && c.call.name === name ? [c.call.args] : []);
  }
  // The rooms, in the order they were written.
  rooms(): string[] {
    return this.module.entities.filter(e => e.type === 'place' && e.space?.kind === 'room').map(e => e.id);
  }
  // Everyone written, by id: people and groups.
  people(): string[] { return this.module.entities.filter(e => e.type === 'group').map(e => e.id); }
  peaceable(id: string): boolean { return this.facts('peaceable').some(([p]) => p === id); }
  // The places someone written is at or lairs in.
  lived(): Set<string> {
    const people = new Set(this.people());
    return new Set([...this.facts('at'), ...this.facts('lair')].filter(([p]) => people.has(p!)).map(([, at]) => at!));
  }
  // Whoever it wrote with a temperament, in the room they are written at, and of what species (none: a person).
  dwellers(): { id: string; room: string; temperament: string; species?: string }[] {
    const at = new Map(this.facts('at').map(([p, room]) => [p!, room!]));
    const kinds = new Map(this.facts('temperament').map(([p, t]) => [p!, t!.replace(/^temper_/, '')]));
    const species = new Map((this.module.people ?? []).flatMap(p => p.raceId && !p.classId ? [[p.id, p.raceId]] : []));
    return this.people().filter(p => at.has(p) && kinds.has(p) && !this.peaceable(p)).map(id => ({ id,
      room: at.get(id)!, temperament: kinds.get(id)!, ...species.has(id) ? { species: species.get(id)! } : {} }));
  }
  // What a thing written is shut in (the takings, in the tollhouse's chest), and the room it lies in.
  holder(id: string): string | undefined { return this.facts('inside').find(([of]) => of === id)?.[1]; }
  room(id: string): string | undefined {
    const at = this.facts('at').find(([of]) => of === id)?.[1], held = this.holder(id);
    return at ?? (held && this.room(held));
  }
  // The places a way leads to from one, as the ways were written.
  beside(place: string): string[] {
    return [...new Set(this.facts('connects').flatMap(([, a, b]) => a === place ? [b!] : b === place ? [a!] : []))];
  }
  // A passage's two ends, as it was written: from, to.
  ends(passage: string): [string, string] | undefined {
    const c = this.facts('connects').find(([p]) => p === passage);
    return c ? [c[1]!, c[2]!] : undefined;
  }
}

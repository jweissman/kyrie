import type { Module } from './module';
import type { Declared, DeclaredField } from './module-source';
import { FileValues } from './file-values';
import { ModuleDeclarations } from './module-declarations';
import type { VocabularyContext } from './vocabulary';
import { DeclarationSites, type Authored } from './declaration-sites';
import { PlainCopy } from './plain-copy';

type Into = Parameters<typeof ModuleDeclarations.declare>[3];
// A value as the module's sites tell it (DeclarationSites): what it is, its name, where its line was and who made it.
export interface Placed { kind: 'passage' | 'observation' | 'action' | 'initial' | DeclaredField['field'];
  name: string | undefined; at: number; generator: string; authored?: Authored }
// What a generator declared for a text as values, declared as the parser comes to where each line was (ModuleSource;
// AX-04, generated-ir.md): before the first of the text's declarations that begins after it, the rest after the last.
// So a file's observations and actions are in the order its lines were written, with nothing of the values in the
// text to parse.
export class DeclaredValues {
  // The values of the text being parsed now (see during).
  private static placing: readonly Declared[] = [];
  // Whether they are this parse's own, to declare as they are: a file's, read of its JSON for it alone (FileValues).
  private static own = false;
  // A parse with these values to declare (ModuleParser.parse), and none after it.
  static during<T>(values: readonly Declared[] | FileValues, parse: () => T): T {
    this.own = values instanceof FileValues;
    this.placing = values instanceof FileValues ? values.taken() : values;
    try { return parse(); } finally { this.placing = []; }
  }
  // A value to put in the module: itself where it is this parse's own, else a copy, the value being the generator's.
  private static given<T>(value: T): T { return this.own ? value : PlainCopy.of(value); }
  // A kind of the module's own (`Kind …`, `Species …`) made as a value: declared with the text's own kinds, before
  // anything else the module declares (ModuleMade, CatalogParser.declare), never where its line was (OR-8067).
  static kind(d: Declared): boolean {
    return 'field' in d && ['localkind', 'localspecies', 'localpeople', 'localcalling'].includes(d.field.field);
  }
  // The module's own kinds made as values, each with where its line was and who made it.
  static kinds(): { field: DeclaredField; at: number; generator: string }[] {
    return this.placing.filter(d => DeclaredValues.kind(d)).map(d => ({
      field: this.given((d as { field: DeclaredField }).field), at: d.at ?? 0,
      generator: `${d.provenance.generator}/${d.provenance.construct}` }));
  }
  // The capabilities the module's values name (`Entity astronomy: capability "Astronomy".`), a copy each: what its
  // own kinds may teach or grant is read with them (CatalogParser.declare); each is declared where its line was too.
  static capabilities(): DeclaredField[] {
    return this.placing.flatMap(d => 'field' in d && d.field.field === 'entity'
      && (d.field.value as { type?: string }).type === 'capability' ? [PlainCopy.of(d.field)] : []);
  }
  // starts: where each of the text's declarations begins, by the character; declare: the text's i-th declared;
  // placed: each value declared, told what it is.
  static interleave(starts: number[], at: { context: VocabularyContext; module: Module; into: Into },
    declare: (i: number) => void, placed: (value: Placed, place: () => void) => void) {
    const sorted = this.placing.filter(d => !DeclaredValues.kind(d)).sort((a, b) => (a.at ?? 0) - (b.at ?? 0));
    let next = 0;
    starts.forEach((start, i) => {
      for (; next < sorted.length && (sorted[next]!.at ?? 0) <= start; next++) {
        const d = sorted[next]!;
        placed(this.known(d), () => this.place(at.context, at.module, d, at.into));
      }
      declare(i);
    });
    for (; next < sorted.length; next++) {
      const d = sorted[next]!;
      placed(this.known(d), () => this.place(at.context, at.module, d, at.into));
    }
  }
  // A value as told, with where its author wrote it where that was kept (Provenance.authored).
  private static known(d: Declared): Placed {
    const { authored } = d.provenance;
    return authored ? { ...this.told(d), authored } : this.told(d);
  }
  private static told(d: Declared): Placed {
    const generator = `${d.provenance.generator}/${d.provenance.construct}`, at = d.at ?? 0;
    if ('passage' in d) { return { kind: 'passage', name: d.passage.id, at, generator }; }
    if ('observation' in d) { return { kind: 'observation', name: d.observation.id, at, generator }; }
    // (An Initially names nothing of its own, as its line does not: DeclarationSites.named.)
    if ('initial' in d) { return { kind: 'initial', name: '', at, generator }; }
    if ('field' in d) { return { kind: d.field.field, name: DeclarationSites.named(d.field.value), at, generator }; }
    return { kind: 'action', name: d.action.id, at, generator };
  }
  // A passage or a field as its line's field is declared; an observation, a topic or an initial fact as the Module
  // element its line makes.
  private static place(context: VocabularyContext, module: Module, d: Declared, into: Into) {
    if ('passage' in d) { ModuleDeclarations.declare(context, module,
      { field: 'passage', value: this.given(d.passage) }, into); }
    else if ('observation' in d) { (module.observations ??= []).push(this.given(d.observation)); }
    else if ('initial' in d) { module.initial.push(this.given(d.initial)); }
    else if ('field' in d) { ModuleDeclarations.declare(context, module, this.given(d.field), into); }
    else { module.actions.push(this.given(d.action)); }
  }
}

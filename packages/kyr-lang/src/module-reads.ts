import type { ModuleGrammar } from './module-grammar';
import type { Module } from './module';
import type { Declared } from './module-source';
import { VocabularyContext, type ReadAmong } from './vocabulary';
import { KeptParses } from './kept-parses';
import type { FileValues } from './file-values';
import { ParseCache } from './parse-cache';
import { PlainCopy } from './plain-copy';
import { ModuleMade } from './module-made';
import { DeclaredValues } from './declared-values';
import { DeclarationParses, type Parts } from './declaration-parses';
import { Grammars } from './grammars';
import { parseAbility } from './parse';
import { ModulePhases, type ParsedFields, type ConformedModule } from './module-phases';

export class ModuleReads {
  // A generator inspecting a complete set of values has no syntax left to parse.
  // Use the same binder, conformance checks and ability validation as a parsed unit.
  static values(context: VocabularyContext, unit: { id: string; name: string; text: string },
    declared: readonly Declared[]): ConformedModule {
    const parsed = ModulePhases.parsed({ ...unit, fields: [], starts: [] });
    const module = DeclaredValues.during(declared, () => ModuleMade.of(context, parsed, (_, run) => run()));
    this.abilities(context, module, unit.text);
    return module;
  }
  static parse(parser: typeof ModuleGrammar, context: VocabularyContext, text: string,
    declared: readonly Declared[]): ConformedModule {
    const key = KeptParses.key(context, text, declared), known = ParseCache.get(context, key, text.length);
    if (!known) { return this.made(parser, { context, key }, text, declared); }
    context.install(known.catalog);
    const copy = ModuleMade.filed(PlainCopy.of(known), text);
    this.abilities(context, copy, text); return ModulePhases.cached(copy);
  }
  // The parse as it is kept, uncopied, for a reader that writes nothing of it (ModuleParser.keptWithin); its abilities
  // were checked by the verbs that stand now (they are among what it asked: VocabularyContext.verbs).
  static kept(parser: typeof ModuleGrammar, context: VocabularyContext, text: string,
    declared: readonly Declared[] | FileValues): Module {
    const key = KeptParses.key(context, text, declared), known = ParseCache.get(context, key, text.length);
    if (!known) {
      return this.made(parser, { context, key, shared: true }, text, declared);
    }
    context.install(known.catalog); return ModuleMade.filed(known, text);
  }
  // A text read and kept: a copy of what is given its reader, or (shared) that itself.
  private static made(parser: typeof ModuleGrammar, at: { context: VocabularyContext; key: string; shared?: boolean },
    text: string, declared: readonly Declared[] | FileValues): ConformedModule {
    const { context, key, shared } = at, began = performance.now();
    const split = context.reading(() => this.chunked(parser, context, text, declared)), matched = performance.now();
    const reading = split.value ? split as ReadAmong<ConformedModule>
      : context.reading(() => this.whole(parser, context, text, declared)), lowered = performance.now();
    const bytes = ParseCache.costs ? new TextEncoder().encode(text).byteLength : text.length;
    ParseCache.costs?.note('parse match', matched - began, { bytes });
    ParseCache.costs?.note('parse lower', lowered - matched, { bytes });
    const checked = context.reading(() => this.abilities(context, reading.value, text));
    const kept = { value: reading.value, reads: [...reading.reads, ...checked.reads] };
    ParseCache.set(context, key, kept, { ms: lowered - began, bytes, size: text.length,
      ...shared ? { shared } : {} });
    return reading.value;
  }
  static syntax(parser: typeof ModuleGrammar, text: string, declared: readonly Declared[] = []): ConformedModule {
    return this.parse(parser, VocabularyContext.none, text, declared);
  }
  // Each hazard's effect read with the verbs the module is read among (one table: OR-2231), and refused where its
  // hazard is written in the module, not at its sentence's first character.
  private static abilities(context: VocabularyContext, module: Module, text: string): void {
    for (const entity of module.entities) {
      if (entity.type !== 'hazard' || !entity.effect) { continue; }
      try { parseAbility(entity.id, entity.name ?? entity.id, entity.effect, context.verbs); } catch (error) {
        const at = new RegExp(`\\bHazard\\s+${entity.id}\\b`).exec(text)?.index;
        if (at === undefined) { throw error; }
        const before = text.slice(0, at).split('\n');
        throw new Error(`Line ${before.length}, col ${before.at(-1)!.length + 1}: Hazard ${entity.id}: `
          + `${(error as Error).message}`);
      }
    }
  }
  static whole(parser: typeof ModuleGrammar, context: VocabularyContext, text: string,
    declared: readonly Declared[] | FileValues): ConformedModule {
    const match = parser.grammar.match(text);
    if (match.failed()) { throw new Error(`Invalid Kyr module: ${Grammars.why(text)}`); }
    const made = parser.semantics(match).ast() as Omit<ParsedFields, 'text'>;
    return DeclaredValues.during(declared, () => ModuleMade.of(context, ModulePhases.parsed({ ...made, text }),
      (i, run) => parser.locatedByStart(made.starts[i]!, text, run)));
  }
  static wholeSyntax(parser: typeof ModuleGrammar, text: string, declared: readonly Declared[] = []): ConformedModule {
    const module = this.whole(parser, VocabularyContext.none, text, declared);
    this.abilities(VocabularyContext.none, module, text); return module;
  }
  static chunked(parser: typeof ModuleGrammar, context: VocabularyContext, text: string,
    declared: readonly Declared[] | FileValues): ConformedModule | undefined {
    return DeclarationParses.module(context, text, declared, t => {
      const match = parser.grammar.match(t);
      return match.failed() ? undefined : parser.semantics(match).parts() as Parts;
    });
  }
  static chunkedSyntax(parser: typeof ModuleGrammar, text: string, declared: readonly Declared[] = []):
    ConformedModule | undefined {
    const module = this.chunked(parser, VocabularyContext.none, text, declared);
    if (module) { this.abilities(VocabularyContext.none, module, text); }
    return module;
  }
}

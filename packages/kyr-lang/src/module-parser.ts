import type { Declared } from './module-source';
import type * as ohm from 'ohm-js';
import { Grammars } from './grammars';
import type { Module, Predicate } from './module';
import { VocabularyContext } from './vocabulary';
import { ModuleReads } from './module-reads';
import { SceneMap } from './scene-map';
import type { ConformedModule } from './module-phases';
import { DeclaredLines } from './declared-lines';
import type { FileValues } from './file-values';
import { ModuleGrammar } from './module-grammar';

// How Kyr is read: a module's text, whole or by its declarations, within a vocabulary or not; and a condition alone.
// What each rule of the grammar is made into is ModuleGrammar's.
export class ModuleParser {
  static get grammar(): ohm.Grammar { return Grammars.quick; }
  static get semantics(): ohm.Semantics { return ModuleGrammar.semantics; }
  // A text parsed before comes back as it was, and declares its own kinds again, as its parse did: a start meanwhile
  // may have put other kinds in their place, and the files read after it place things of these kinds. Kept by the
  // text and what it read of the kinds it was read among (the review's H7; 26 November's review, §1).
  // declared: what a generator declared for the text as values, each declared where its line was (ModuleSource,
  // AX-04), and kept with the text (the same text with other values is another module).
  // A lowered script's (SceneMap) is said at the script's line where it fails.
  // A text holding values made by a writer (DeclaredLines) is parted first: the values declared, the Kyr parsed.
  static parse(text: string, declared: readonly Declared[] = []): ConformedModule {
    const p = DeclaredLines.within(text, declared); SceneMap.alias(text, p.text);
    return SceneMap.located(text, () => ModuleReads.syntax(ModuleGrammar, p.text, p.declared));
  }
  static readonly valuesWithin = ModuleReads.values.bind(ModuleReads);
  static parseWithin(context: VocabularyContext, text: string, declared: readonly Declared[] = []): ConformedModule {
    SceneMap.within(text, context);
    const p = DeclaredLines.within(text, declared); SceneMap.alias(text, p.text);
    return SceneMap.located(text, () => ModuleReads.parse(ModuleGrammar, context, p.text, p.declared));
  }
  // The parse as it is kept, uncopied (KeptParses), for a reader that writes nothing of it: a file's, and what was
  // declared beside it (FileValues).
  static keptWithin(context: VocabularyContext, text: string, values?: FileValues): Module {
    SceneMap.within(text, context);
    const p = values?.key ? { text, declared: values } : DeclaredLines.within(text, []);
    SceneMap.alias(text, p.text);
    return SceneMap.located(text, () => ModuleReads.kept(ModuleGrammar, context, p.text, p.declared));
  }
  static whole(text: string, declared: readonly Declared[] = []): ConformedModule {
    const p = DeclaredLines.within(text, declared); SceneMap.alias(text, p.text);
    return SceneMap.located(text, () => ModuleReads.wholeSyntax(ModuleGrammar, p.text, p.declared));
  }
  // A kept script's Kyr read again for its records (SceneMap.placed), within a fork of the vocabulary it was read in.
  static reread(text: string, context?: VocabularyContext): ConformedModule {
    return context ? this.parseWithin(context.fork(), text) : this.parse(text);
  }
  static wholeWithin(context: VocabularyContext, text: string, declared: readonly Declared[] = []): ConformedModule {
    SceneMap.within(text, context);
    const p = DeclaredLines.within(text, declared); SceneMap.alias(text, p.text);
    return SceneMap.located(text, () => ModuleReads.whole(ModuleGrammar, context, p.text, p.declared));
  }
  // The text's declarations, each its kept field where it was parsed before, the rest matched (DeclarationParses),
  // read as its header and each declaration's field and text.
  static chunked(text: string, declared: readonly Declared[] = []): ConformedModule | undefined {
    const p = DeclaredLines.within(text, declared); SceneMap.alias(text, p.text);
    return ModuleReads.chunkedSyntax(ModuleGrammar, p.text, p.declared);
  }
  static chunkedWithin(context: VocabularyContext, text: string, declared: readonly Declared[] = []):
    ConformedModule | undefined {
    const p = DeclaredLines.within(text, declared); SceneMap.alias(text, p.text);
    return ModuleReads.chunked(ModuleGrammar, context, p.text, p.declared);
  }
  static predicate(text: string): Predicate { return ModuleGrammar.predicate(text); }
}
SceneMap.reread = ModuleParser.reread.bind(ModuleParser);

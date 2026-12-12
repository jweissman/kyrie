import type { VocabularyContext } from 'kyr-lang';
import { Installed } from './installed';

// The setting's catalogs as the language reads a module against them (kyr-lang's VocabularyContext: its kinds of
// thing, a module's own kinds made from them, its edition and macros), as the runtime asks of the installation in
// scope (platform separation's stage 3, canon-ports.md). The content and the campaign had made it from the canon
// directly (CanonVocabulary); the fantasy rules give it here. Asked of with none installed, it says so by name.
export interface VocabularyDomain {
  // A fresh context, each a reading of its own (a module's kinds installed into one are never another's).
  context(): VocabularyContext;
}
export class Vocabularies {
  static context(): VocabularyContext { return Installed.need('vocabulary').context(); }
}

import { VocabularyContext, type KindsMade, type LocalCallingSpec, type LocalKindSpec, type LocalPeopleSpec,
  type LocalSpeciesSpec, type Vocabulary,
  MercyMacros } from 'kyr-lang';
import { LocalKinds } from './local-catalog';
import type { LocalCatalog } from '../rules/module-kinds';
import { Canon } from './canon';
import { FantasyVerbs } from './fantasy-verbs';
import voices from '../../data/rules/voices.mercy' with { type: 'text' };

// The setting's catalogs as the language reads a module against them (see Vocabulary): its kinds of thing, and a
// module's own kinds made from them. Given to the language as this is imported, by whatever loads the setting (the
// content), so that the language itself imports none of it.
export class CanonVocabulary implements Vocabulary {
  readonly id = 'canon';
  // The fantasy rules' macros (data/rules/voices.mercy), read at the first use a module makes of one.
  static readonly macros = MercyMacros.library(voices, 'data/rules/voices.mercy');
  // The rules' standard verbs (FantasyVerbs: resolve, and the key of their edition) are read from the rules as the
  // first of them is asked for, and not as a context is made: a game taken up, whose every module is read already, had
  // read six files of rules for the name of the edition, a quarter of a second of a page that keeps no parses yet
  // (OR-13225).
  static context(): VocabularyContext {
    return new VocabularyContext(new CanonVocabulary(), [], {
      edition: FantasyVerbs, bind: FantasyVerbs.forRules, macros: CanonVocabulary.macros,
    });
  }
  constructor(private readonly local = new LocalKinds()) {}
  fork(): Vocabulary { return new CanonVocabulary(this.local.fork()); }
  fingerprint(): string { return this.local.fingerprint(); }
  kind(id: string): { name: string; use?: unknown } | undefined {
    const item = this.local.kind(id) ?? Canon.item(id);
    return item ? { name: item.name, ...item.use ? { use: item.use } : {} } : undefined;
  }
  item(module: string, spec: LocalKindSpec, capabilities: ReadonlySet<string>):
    NonNullable<LocalCatalog['items']>[string] { return this.local.item(module, spec, capabilities); }
  species(module: string, spec: LocalSpeciesSpec): NonNullable<LocalCatalog['species']>[string] {
    return this.local.speciesKind(module, spec);
  }
  people(module: string, spec: LocalPeopleSpec): NonNullable<LocalCatalog['peoples']>[string] {
    return this.local.people(module, spec);
  }
  calling(module: string, spec: LocalCallingSpec): NonNullable<LocalCatalog['callings']>[string] {
    return this.local.calling(module, spec);
  }
  install(catalog: KindsMade | undefined): void { this.local.install(catalog); }
  signature(name: string): string | undefined { return this.local.signature(name); }
  ability(id: string): { name: string; unsupported?: Record<string, string> } | undefined {
    return Canon.abilities[Canon.resolve('abilities', id)];
  }
}

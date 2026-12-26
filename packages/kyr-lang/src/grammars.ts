import * as ohm from 'ohm-js';
import kyr from './Kyr.recipe.json';
import effect from './KyrEffect.recipe.json';
import quick from './KyrQuick.recipe.json';
import { QuickMatch } from './quick-match';

// The Kyr grammars, loaded from the recipes ohm made of their sources (scripts/grammar-recipes.ts, the package's), not
// compiled from the sources in every process: 7 ms where compiling Kyr.ohm and the effect grammar had been 0.22 s of
// every start. A recipe kept apart from its source fails test/grammar-recipes. They stand base first (OR-2156), each
// on the one below and naming none above: KyrCore (names, literals, Deem slots, typed parameters), KyrEffect (what an
// ability does), Kyr (World: modules and their declarations), and KyrQuick, Kyr read faster.
export class Grammars {
  // ohm makes a grammar from its recipe; its typings do not declare it.
  private static readonly make = (recipe: unknown): ohm.Grammar =>
    QuickMatch.of((ohm as unknown as { makeRecipe(recipe: unknown): ohm.Grammar }).makeRecipe(recipe));
  static readonly kyr: ohm.Grammar = Grammars.make(kyr);
  // Effect Kyr: an ability's or an item's use's sentences (AbilityParser).
  static readonly effect: ohm.Grammar = Grammars.make(effect);
  // The base every level reads with, the one KyrEffect's recipe holds beneath it.
  static readonly core: ohm.Grammar = Grammars.effect.superGrammar;
  // Kyr read faster, matching exactly where Kyr does (see KyrQuick.ohm): what the parser reads with; a text it does
  // not match is told why by Kyr as written.
  static readonly quick: ohm.Grammar = Grammars.make(quick);
  // Why a text KyrQuick does not match is not Kyr, as Kyr as written says it.
  static why(text: string, rule?: string): string {
    const written = Grammars.kyr.match(text, rule);
    return written.failed() ? `${written.message}${Grammars.hint(text, written.getRightmostFailurePosition())}`
      : 'Kyr as written reads it';
  }
  // What an author most often writes the other way round, said where the parse stops on it (The Ninth Voice's friction
  // 9, AU-27: `says "…" once` on a Rule had pointed at its brace).
  private static hint(text: string, at: number): string {
    const line = text.slice(text.lastIndexOf('\n', at - 1) + 1, at);
    return /^\s*Rule\b/.test(line) && /^once\b/.test(text.slice(at)) && /\bsays\s+"/.test(line)
      ? '\nHint: a Rule is told once by `once` before what it says: Rule <id> when <condition> once says "…" { … }' : '';
  }
}

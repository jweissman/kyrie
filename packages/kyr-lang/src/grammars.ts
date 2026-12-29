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
  // Each made as it is first asked to read, not as the package loads: a world made ahead is taken up and played on with
  // no text of any read (OR-13480).
  private static readonly made: Partial<Record<'kyr' | 'effect' | 'quick', ohm.Grammar>> = {};
  static get kyr(): ohm.Grammar { return this.made.kyr ??= this.make(kyr); }
  // Effect Kyr: an ability's or an item's use's sentences (AbilityParser).
  static get effect(): ohm.Grammar { return this.made.effect ??= this.make(effect); }
  // The base every level reads with, the one KyrEffect's recipe holds beneath it.
  static get core(): ohm.Grammar { return this.effect.superGrammar; }
  // Kyr read faster, matching exactly where Kyr does (see KyrQuick.ohm): what the parser reads with; a text it does
  // not match is told why by Kyr as written.
  static get quick(): ohm.Grammar { return this.made.quick ??= this.make(quick); }
  // Why a text KyrQuick does not match is not Kyr, as Kyr as written says it.
  static why(text: string, rule?: string): string {
    const written = Grammars.kyr.match(text, rule);
    return written.failed() ? `${written.message}${Grammars.hint(text, written.getRightmostFailurePosition())}`
      : 'Kyr as written reads it';
  }
  // What an author most often writes the other way round, or as it is said, given where the parse stops on it: a Rule's
  // `says "…" once`, which had pointed at its brace (The Ninth Voice's friction 9, AU-27); a place's line with its
  // `as sign` after its condition, and gold spent as a thing of a kind is (The Hill Goes Home's friction, OR-12861).
  private static readonly slips: readonly { before: RegExp; from: RegExp; say: string }[] = [
    { before: /^\s*Rule\b.*\bsays\s+"/, from: /^once\b/, say: 'a Rule is told once by `once` before what it says: '
      + 'Rule <id> when <condition> once says "…" { … }' },
    { before: /^\s*Rule\s+\w+\s+$/, from: /^(?:once|says)\b/, say: 'a Rule says when it holds before it is told, once or '
      + 'each time: Rule <id> when <condition> once says "…" { … }' },
    { before: /^\s*Observe\b.*\bwhen\b/, from: /^(?:as|by|noticed|against)\b/, say: 'what a line is, and how it '
      + 'is perceived, stand before its condition: Observe <id> at <place> as sign when <condition> "…".' },
    { before: /\bSpend\s+$/, from: /^\d+\s+gold\b/, say: 'gold is a measure of whoever has it: Decrease '
      + 'quantity(actor, gold) by 15. (in a scene, `(pay 15 gold)`, or `(pay Nell 15 gold)`)' },
  ];
  private static hint(text: string, at: number): string {
    const line = text.slice(text.lastIndexOf('\n', at - 1) + 1, at), rest = text.slice(at);
    const slip = Grammars.slips.find(s => s.before.test(line) && s.from.test(rest));
    return slip ? `\nHint: ${slip.say}` : '';
  }
}

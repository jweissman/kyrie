import type { Change } from './module';
import { ModuleParser } from './module-parser';

// An author's statement where it stands (a scene's act in place, `(Assert fateTold(ysmay).)`: OR-8397), read by the
// statement grammar as written, its full stop or none: the parser's own changes, a guarded one's guard with it. None
// where the grammar refuses the words as one statement, which the lowering then writes as it was written.
export class StatementsInPlace {
  // One match: a statement ended (`.`, or a guard's block `}`) is a Consequence, one without its full stop a Change.
  static read(text: string): Change[] | undefined {
    const match = ModuleParser.grammar.match(text, /[.}]$/.test(text) ? 'Consequence' : 'Change');
    return match.failed() ? undefined : [ModuleParser.semantics(match).ast() as Change | Change[]].flat();
  }
  // An author's words read as one rule of the grammar where they stand (a THING page's own line, `Change bank "Bank
  // the stove" from cold to lit.`, as a ThingPart: OR-8410): what the parser makes of it, or none where it refuses.
  static as(text: string, rule: string): { value: unknown } | undefined {
    const match = ModuleParser.grammar.match(text, rule);
    return match.failed() ? undefined : { value: ModuleParser.semantics(match).ast() };
  }
}

import type { Change } from './module';
import { ModuleParser } from './module-parser';

// An author's statement where it stands (a scene's act in place, `(Assert fateTold(ysmay).)`: OR-8397), read by the
// statement grammar as written, its full stop or none: the parser's own changes, a guarded one's guard with it. None
// where the grammar refuses the words as one statement, which the lowering then writes as it was written.
export class StatementsInPlace {
  static read(text: string): Change[] | undefined {
    for (const rule of ['Consequence', 'Change']) {
      const match = ModuleParser.grammar.match(text, rule);
      if (!match.failed()) { return [ModuleParser.semantics(match).ast() as Change | Change[]].flat(); }
    }
    return undefined;
  }
}

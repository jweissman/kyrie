import type { Question } from '../frame/talk-question';
import { RowDepths } from '../frame/row-depths';
import { RowDepth } from '../frame/row-depth';
import { Typography } from '../presentation/typography';
import type { Listed, Offered } from './terminal';

// A row's three depths as the terminal says them (OR-2223, RowDepth): each row led with printed by its intent, as the
// page draws it on a phone, its title and why it bears its colours said on asking ("about 2", or the human mode's own
// asking) where the engine says it has more (Depth.more, OR-2270), all of it the engine's question's. A row is still
// chosen by its number, its id, its intent or its title.
export class TerminalDepths {
  // The rows led with, each with its intent and what asking about it says, where the question holds its depths.
  static deepened(offered: Offered, question: Question | undefined): Offered {
    const depths = RowDepths.of(question);
    if (!depths.size) { return offered; }
    return { ...offered, first: offered.first.map(c => {
      const d = depths.get(c.id);
      if (!d) { return c; }
      // Its intent where its name is the engine's title of it and that is wider than one of the four; a name of the
      // terminal's own (the parity measure's divergences: scripts/offer-parity.ts) is printed as it is.
      const short = d.title === c.name && d.intent !== c.name;
      // What asking says, only where the engine says there is more to it than its words (Depth.more, OR-2270).
      return { ...c, ...short ? { intent: d.intent } : {}, ...d.more ? { look: [d.title, ...RowDepth.look(d)] } : {} };
    }) };
  }
  // "about <n>": the nth row led with, whole: its title, and why it bears each colour it does.
  static about(answer: string, first: readonly Listed[]): boolean {
    const n = /^(about|title|why) (\d+)$/.exec(answer)?.[2];
    if (!n) { return false; }
    const c = first[Number(n) - 1];
    if (!c) { console.log(`There is no ${n} among those led with.`); return true; }
    for (const line of c.look ?? [c.name]) { console.log(`  ${Typography.plain(line)}`); }
    return true;
  }
}

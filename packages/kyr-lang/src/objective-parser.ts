import type * as ohm from 'ohm-js';
import { Bearing } from './bearing';
import type { Predicate } from './module';
import { ModuleGrammar } from './module-grammar';

type Node = ohm.Node;
type Field = { field: string; value: unknown };

// An aim: its id, the condition it holds while, what it is for where its author says (Objective … when … until
// lit(leads) …), what it is toward (… toward keeper "…": see ObjectiveTarget), and its words. Held while the one holds
// and the other does not: `until` is kept beside, the part of the condition that ends it done (OR-11551). After its id,
// the aim it is the next step of (Objective … after child_hear when …), which says nothing of when either is held.
export class ObjectiveParser {
  static of({ id, after, when, until, toward, text }:
    Record<'id' | 'after' | 'when' | 'until' | 'toward' | 'text', Node>): Field {
    const aim = toward.children[0], ids = aim?.children[1]!.asIteration().children.map(c => c.sourceString) ?? [];
    const route = aim?.children[2]?.children[0]?.children[1]?.sourceString;
    const held = ModuleGrammar.ast(when) as Predicate, over = until.children[0]?.children[1];
    const ends = over && ModuleGrammar.ast(over) as Predicate;
    const first = after.children[0]?.children[1]?.sourceString;
    return { field: 'objective', value: { id: id.sourceString, ...first ? { after: first } : {}, ...ends ? { until: ends,
      when: { kind: 'and', left: held, right: Bearing.undone(ends) } } : { when: held }, text: ModuleGrammar.ast(text), ...ids.length ? { toward: ids } : {}, ...route ? { route } : {} } };
  }
}

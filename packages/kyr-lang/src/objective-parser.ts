import type * as ohm from 'ohm-js';
import { ModuleGrammar } from './module-grammar';

type Node = ohm.Node;
type Field = { field: string; value: unknown };

// An aim: its id, the condition it holds while, what it is toward where its author says (Objective … toward keeper
// "…": see ObjectiveTarget), and its words.
export class ObjectiveParser {
  static of(id: Node, when: Node, toward: Node, text: Node): Field {
    const aim = toward.children[0], ids = aim?.children[1]!.asIteration().children.map(c => c.sourceString) ?? [];
    const route = aim?.children[2]?.children[0]?.children[1]?.sourceString;
    return { field: 'objective', value: { id: id.sourceString, when: ModuleGrammar.ast(when),
      text: ModuleGrammar.ast(text), ...ids.length ? { toward: ids } : {}, ...route ? { route } : {} } };
  }
}

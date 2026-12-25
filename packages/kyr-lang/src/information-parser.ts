import type * as ohm from 'ohm-js';
import type { Predicate } from './module';
import type { LawSpec } from './way-laws';

type Node = ohm.Node;
type Field = { field: string; value: unknown };
// What a module says can be learned (Discovery), read from its declarations: a discovery told plainly, who knows it
// already, who is denied it, and who speaks a source (the discoveries with parts and their sources are read by
// ModuleParser, whose grammar actions take more parts than a parser's other methods may).
export class InformationParser {
  // What a rule's or an event's words teach whoever hears them (Thrume F1, The Patient Star's 8).
  static teaching(teaches: Node): { teaches?: string } {
    return teaches.children.length ? { teaches: teaches.children[0]!.children[1]!.sourceString } : {};
  }
  static EventLine(text: Node, by: Node) {
    return { text: InformationParser.ast(text) as string,
      ...(by.children.length ? { by: by.children[0]!.children[2]!.sourceString } : {}) };
  }
  static passage(first: Node, _commas: Node, rest: Node) {
    const lines = [first, ...rest.children].map(n => InformationParser.ast(n) as import('./module').EventLine);
    const by = lines.find(l => l.by)?.by;
    return { text: lines.map(l => l.text).join(' '), ...by ? { by, lines } : {} };
  }
  static told(passage: Node) {
    return InformationParser.ast(passage) as ReturnType<typeof InformationParser.passage>;
  }
  static entity(id: Node, type: Node, passage: Node, { binding, runs, law }: { binding: Node; runs: Node;
    law: Node }): Field {
    const { text, lines } = InformationParser.told(passage);
    if (type.sourceString !== 'fact' && (lines || passage.children[2]!.children.length)) {
      throw new Error('Only a fact can carry a passage');
    }
    if (runs.children.length && type.sourceString !== 'passage') {
      throw new Error(`${id.sourceString} is a ${type.sourceString}: only a passage runs to a side`);
    }
    return { field: 'entity', value: { id: id.sourceString, type: type.sourceString, name: text, ...lines ? { lines } : {},
      ...(binding.children.length ? { creatureId: InformationParser.ast(binding.children[0]!) } : {}),
      ...(runs.children.length ? InformationParser.ast(runs.children[0]!) as object : {}),
      ...InformationParser.law(id.sourceString, type.sourceString, law) } };
  }
  // What a law says of the ways of its places (WayLaws), each opening one more thing they wait on, as a Passage's are.
  private static law(id: string, type: string, parts: Node): { law?: LawSpec } {
    if (!parts.children.length) { return {}; }
    if (type !== 'law') { throw new Error(`${id} is a ${type}: only a law says what the ways of its places are`); }
    const law: LawSpec = {};
    for (const said of parts.children.map(p => InformationParser.ast(p) as LawSpec)) {
      Object.assign(law, said, said.openings ? { openings: [...law.openings ?? [], ...said.openings] } : {});
    }
    const end = law.into && (law.into.to ?? law.into.id);
    if (end && end !== id) { throw new Error(`Law ${id} needs something going to or from ${end}: say it of ${id}, its own places`); }
    return { law };
  }
  static Unless(_unless: Node, predicate: Node): Predicate { return InformationParser.ast(predicate) as Predicate; }
  static Falls(_one: Node, _way: Node, _down: Node, unless: Node): LawSpec {
    return { falls: unless.children.length ? { unless: InformationParser.ast(unless.children[0]!) as Predicate } : {} };
  }
  static readonly actions = {
    ToldPassage: InformationParser.passage,
    EventLine: InformationParser.EventLine,
    Information_plain: InformationParser.InformationPlain, KnownBy: InformationParser.KnownBy,
    DeniedBy: InformationParser.DeniedBy, Speakers: InformationParser.Speakers,
  };
  static InformationPlain(_discovery: Node, id: Node, text: Node, _dot: Node): Field {
    return { field: 'information', value: { id: id.sourceString, text: InformationParser.ast(text) as string, sources: [] } };
  }
  static KnownBy(_known: Node, _by: Node, actors: Node, _dot: Node): Field {
    return { field: 'knownBy', value: actors.asIteration().children.map(InformationParser.text) };
  }
  static DeniedBy(_denied: Node, _by: Node, actors: Node, _dot: Node): Field {
    return { field: 'deniedBy', value: actors.asIteration().children.map(InformationParser.text) };
  }
  static Speakers(_spoken: Node, _by: Node, actors: Node): string[] {
    return actors.asIteration().children.map(InformationParser.text);
  }
  private static ast(node: Node): unknown { return (node as ohm.Node & { ast(): unknown }).ast(); }
  private static text(this: void, node: Node): string { return node.sourceString; }
}

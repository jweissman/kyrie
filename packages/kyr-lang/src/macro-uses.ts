import type * as ohm from 'ohm-js';
import type { Module } from './module';
import { SemanticRecords as S, type Span } from './semantic-record';
import type { MacroArgument, MacroUse, VocabularyContext } from './vocabulary';

type Node = ohm.Node;
type Field = { field: string; value: unknown };
// An expansion's source and the symbols its library assigned to it. The library need not be
// installed in the reader, which already has the expanded declarations.
export interface ExpansionSource {
  use: MacroUse & { span?: Span }; definition: { file: string; line: number };
  names: [string, string][]; rules: string[]; objectives: string[]; entities: string[];
}
// A macro used in World Kyr (OR-2461's second proving case;
// packages/kyr-lang/doc/design/direction-2026-11-29-mercy.md (archived: docs-prune-2026-12-28)): a shape of World
// declarations written once in Mercy (a
// Macro, given by the setting: MercyMacros), used by name with what fills its holes and the id its declarations are
// named by: Use voice(candlewick, calling_ranger, "{?m} goes along the foot of the houses…") as qv_voice_court. World
// names no macro: the use is read as its arguments (words, a condition, a name or a figure, by what each is written
// as), and the setting's library says what the macro is, checks each argument against its hole and fills its body,
// which is read by World as any declaration is. What it makes is declared where the use is written, so a name it
// declares, a complaint about it and a rule's id in a trace (the use's own id) all name the use; a semantic record
// (kind expansion) keeps the macro, its definition's line and what filled each hole.
export class MacroUses {
  static readonly actions = { Use: MacroUses.parse, UseCall: MacroUses.call, UseArguments: MacroUses.args,
    UseAs: MacroUses.as, UseArgument: MacroUses.argument, UseNamed: MacroUses.named,
    UseValue_words: MacroUses.words, UseValue_predicate: MacroUses.predicate, UseValue_value: MacroUses.value };
  // Use = "Use" UseCall UseAs
  static parse(word: Node, call: Node, as: Node) {
    const value: MacroUse & { span: Span } = { id: MacroUses.ast(as) as string,
      ...MacroUses.ast(call) as Omit<MacroUse, 'id'>, span: S.span(word) };
    return { field: 'use', value };
  }
  // UseCall = ident UseArguments
  static call(macro: Node, args: Node) { return { macro: macro.sourceString, args: MacroUses.ast(args) }; }
  // UseArguments = "(" ListOf<UseArgument, ","> ")"
  static args(_open: Node, args: Node, _close: Node): MacroArgument[] {
    return args.asIteration().children.map(a => MacroUses.ast(a) as MacroArgument);
  }
  // UseAs = "as" ident "."
  static as(_as: Node, id: Node, _dot: Node): string { return id.sourceString; }
  // UseArgument = UseNamed? UseValue
  static argument(name: Node, value: Node): MacroArgument {
    return { ...name.children.length ? { name: MacroUses.ast(name.children[0]!) as string } : {},
      ...MacroUses.ast(value) as Omit<MacroArgument, 'name'> };
  }
  static named(name: Node, _colon: Node): string { return name.sourceString; }
  // Each argument as written, and what it was read as: the library checks it against its hole.
  static words(text: Node) { return { kind: 'words', text: text.sourceString }; }
  static predicate(p: Node) { return { kind: 'predicate', text: p.sourceString }; }
  static value(v: Node) { return { kind: 'value', text: v.sourceString }; }
  private static ast(node: Node): unknown { return (node as unknown as { ast(): unknown }).ast(); }
  // The use expanded by the context's library and each declaration it makes declared, as a During's are; recorded.
  static declare(context: VocabularyContext, module: Module, use: MacroUse & { span?: Span },
    declare: (field: Field) => void): void {
    if ((module.semantic ?? []).some(r => r.kind === 'expansion' && r.name === use.id)) {
      throw new Error(`Duplicate use ${use.id}`);
    }
    const library = context.macros;
    if (!library) { throw new Error(`Use of ${use.macro}: no macro is known to this reading (the setting gives them)`); }
    const { fields, bindings, named, definition } = library.expand(use);
    for (const f of fields) { declare(f); }
    MacroUses.record(module, { use, definition, names: named.map(role => [role, bindings[role]!]),
      rules: MacroUses.ids(fields, 'rule'), objectives: MacroUses.ids(fields, 'objective'),
      entities: [...MacroUses.ids(fields, 'entity'), ...MacroUses.ids(fields, 'place')] });
  }
  static record(module: Module, spec: ExpansionSource) {
    const { use, definition, names, rules, objectives, entities } = spec;
    S.add(module, { input: { kind: 'expansion', spec },
      kind: 'expansion', name: use.id, words: use.macro, ...use.span ? { span: use.span } : {},
      provenance: { generator: `Macro ${use.macro}`, construct: `${definition.file}:${definition.line}` },
      participants: names.map(([role, id]) => ({ role, id })), phases: [], requires: [], effects: [],
      lowered: { rules, pursuits: [], objectives, entities }, serves: [] });
  }
  private static ids(fields: Field[], field: string): string[] {
    return fields.filter(f => f.field === field).map(f => String((f.value as { id?: unknown }).id));
  }
}

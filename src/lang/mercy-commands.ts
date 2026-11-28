import * as ohm from 'ohm-js';
import mercy from './Mercy.recipe.json';

// A command as Mercy reads it (Mercy.ohm; OR-2157, Mercy's first spike): what any client sends the engine, the page's
// perform, the terminal's step, a runner's line, as a value with parts, and printed back as it was sent.
//   act:   an operator and its arguments, grounded (take_item(origin__stick,region__member_party_1))
//   lens:  a way of acting on what follows (travel:drove__pens, focus:talk:pans__ianto, fight:through)
//   facet: one of a thing's facets (adit__bait#look, drove__clerk#talk)
//   name:  an act, an aim or a topic by its name alone (drove__owain_count_t, wait)
// and within it, in turn: a row of what it opens, by its place and its label (/0:Talk), or a target (/region__…).
export type MercyStep = { kind: 'act'; verb: string; args: string[] } | { kind: 'lens'; lens: string; of: MercyStep }
  | { kind: 'facet'; of: string; facet: string } | { kind: 'name'; name: string };
export type MercyWithin = { kind: 'row'; index: string; label: string } | { kind: 'at'; step: MercyStep };
export interface MercyCommand { step: MercyStep; within: MercyWithin[] }
type Node = ohm.Node;
export class MercyCommands {
  private static made?: { grammar: ohm.Grammar; semantics: ohm.Semantics };
  // Made at the first command read, not as the language loads: only what reads commands carries Mercy's recipe.
  private static get mercy() {
    if (this.made) { return this.made; }
    const grammar = (ohm as unknown as { makeRecipe(recipe: unknown): ohm.Grammar }).makeRecipe(mercy);
    const semantics = grammar.createSemantics().addOperation<unknown>('value', {
      command: MercyCommands.command, commandAct: MercyCommands.act, commandLens: MercyCommands.lens,
      commandFacet: MercyCommands.facet, commandName: MercyCommands.name, commandWithin_row: MercyCommands.row,
      commandWithin_at: MercyCommands.at });
    return this.made = { grammar, semantics };
  }
  private static value(n: Node): unknown { return (n as Node & { value(): unknown }).value(); }
  private static command(this: void, step: Node, within: Node) {
    return { step: MercyCommands.value(step), within: within.children.map(MercyCommands.value) };
  }
  private static act(this: void, verb: Node, _open: Node, args: Node, _close: Node) {
    return { kind: 'act', verb: verb.sourceString, args: args.asIteration().children.map(a => a.sourceString) };
  }
  private static lens(this: void, lens: Node, _colon: Node, of: Node) {
    return { kind: 'lens', lens: lens.sourceString, of: MercyCommands.value(of) };
  }
  private static facet(this: void, of: Node, _hash: Node, facet: Node) {
    return { kind: 'facet', of: of.sourceString, facet: facet.sourceString };
  }
  private static name(this: void, name: Node) { return { kind: 'name', name: name.sourceString }; }
  private static row(this: void, _slash: Node, index: Node, _colon: Node, label: Node) {
    return { kind: 'row', index: index.sourceString, label: label.sourceString };
  }
  private static at(this: void, _slash: Node, step: Node) { return { kind: 'at', step: MercyCommands.value(step) }; }
  // The command a text is, or why it is none.
  static read(text: string): MercyCommand {
    const { grammar, semantics } = this.mercy, match = grammar.match(text, 'command');
    if (match.failed()) { throw new Error(`Not a Mercy command: ${JSON.stringify(text)}: ${match.shortMessage}`); }
    return (semantics(match) as unknown as { value(): MercyCommand }).value();
  }
  static print(command: MercyCommand): string {
    return MercyCommands.step(command.step) + command.within.map(w => w.kind === 'row' ? `/${w.index}:${w.label}`
      : `/${MercyCommands.step(w.step)}`).join('');
  }
  private static step(s: MercyStep): string {
    switch (s.kind) {
      case 'act': return `${s.verb}(${s.args.join(',')})`;
      case 'lens': return `${s.lens}:${MercyCommands.step(s.of)}`;
      case 'facet': return `${s.of}#${s.facet}`;
      case 'name': return s.name;
    }
  }
  // Whether a text reads as a command and prints back as it was.
  static again(text: string): boolean {
    try { return MercyCommands.print(MercyCommands.read(text)) === text; } catch { return false; }
  }
}

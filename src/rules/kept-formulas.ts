import { Deem } from 'deem';
import { ExpressionCompiler, type Evaluator } from 'deem/src/compiler';
import type { Expression } from 'deem/src/preview';

export type Formulas = Record<string, Expression>;
interface Compiled { tree: Expression; evaluate: Evaluator }
// Deem's own store of what it has compiled, by the formula's text, which it reads before its grammar.
interface Store { compiled: Map<string, Compiled>; compile(text: string): Compiled }

// Formulas read ahead (OR-7850): the trees scripts/generation-formulas.ts kept, given to Deem as though its grammar had
// read them in this process, each made into what is run when it is first asked. Deem has no word for this yet, so its
// store is reached here and nowhere else; test/small/kept-formulas fails if it is no longer where it was.
export class KeptFormulas implements Compiled {
  private made?: Evaluator;
  private constructor(readonly tree: Expression) {}
  get evaluate(): Evaluator { return this.made ??= ExpressionCompiler.compile(this.tree); }
  private static get store(): Store { return Deem as unknown as Store; }
  static give(formulas: Formulas): void {
    const { compiled } = this.store;
    for (const [text, tree] of Object.entries(formulas)) {
      if (!compiled.has(text)) { compiled.set(text, new KeptFormulas(tree)); }
    }
  }
  // A formula's tree as the grammar reads it, none where the text is no formula.
  static read(text: string): Expression | undefined {
    try { return this.store.compile(text).tree; } catch { return undefined; }
  }
}

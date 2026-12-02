import type { Expressions } from '../rules/expressions';

// Dice that count what they settle (InstalledModule.rolled).
export class CountedDice {
  constructor(private readonly dice: Expressions, private readonly rolled: { n: number }) {}
  number(expression: string): number { this.rolled.n++; return this.dice.number(expression); }
}

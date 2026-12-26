import { Deem, StandardLibrary, type DeemFunc, type DeemValue } from 'deem';
import { CastingLevel } from './casting-level';

export type Values = Record<string, number> | (() => Record<string, number>);
// One key's draws (Expressions.keyed), seeded. Dice alone (1d20: seven in ten of all that a fight asks) are thrown at
// once; anything else is Deem's to read, over the same stream, and its runtime is made the first time one is asked for
// (OR-8587: most of a fight's streams throw dice and no more).
export class Draws {
  private static readonly dice = /^(\d+)d(\d+)$/;
  private readonly drawn: Record<string, DeemFunc>;
  private runtime?: Deem;
  // given: the functions beside the library's own, a name given again standing over it.
  constructor(seed: number, private readonly given: Readonly<Record<string, DeemFunc>>) {
    this.drawn = StandardLibrary.probability(seed);
  }
  // context: what the expression may read, or how that is worked out, which dice alone never ask (a blow's every roll
  // had its striker's fifteen values worked out for it).
  evaluate(expression: string, context: Values): DeemValue {
    const dice = Draws.dice.exec(expression);
    if (dice) { return (this.given.roll ?? this.drawn.roll!)(Number(dice[1]), Number(dice[2])); }
    this.runtime ??= new Deem({ stdlib: { ...this.drawn, ...this.given } });
    return this.runtime.evaluate(CastingLevel.expand(expression), typeof context === 'function' ? context() : context);
  }
}

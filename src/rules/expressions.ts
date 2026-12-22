import { Deem, type DeemFunc } from 'deem';
import { Fighting } from './fighting';
import { CastingLevel } from './casting-level';
import type { Amount } from 'kyr-lang';

// Deem's expressions as the rules throw them, seeded: the kernel's own functions (an ability score's modifier), and
// those a rules domain gives as it is installed (the fantasy rules' names for a story's people:
// src/canon/fantasy-functions.ts, given by the setting's install at the composition root). OR-7212: the rules import
// no domain.
export class Expressions {
  private static functions: Record<string, DeemFunc> = { statMod: Fighting.statMod as DeemFunc };
  // A domain's functions, beside the kernel's (a name given again, the later stands).
  static extend(functions: Record<string, DeemFunc>): void { this.functions = { ...this.functions, ...functions }; }
  // The kernel's functions and those given, as one table (a Deem runtime's stdlib).
  static get stdlib(): Readonly<Record<string, DeemFunc>> { return this.functions; }
  private runtime: Deem;
  private readonly base: string;
  // A stream of draws for each key it is asked under (see keyed), made when first asked.
  private readonly streams = new Map<string, Deem>();
  static seed(seed: string): number {
    let hash = 2166136261;
    for (const char of seed) { hash = Math.imul(hash ^ char.charCodeAt(0), 16777619); }
    return hash >>> 0;
  }
  constructor(seed: string, private readonly overrides: Record<string, DeemFunc> = {}) {
    this.base = seed;
    this.runtime = new Deem({ seed: Expressions.seed(seed), stdlib: { ...Expressions.functions, ...this.overrides } });
    this.streams.set('', this.runtime);
  }
  // Draws from here on from the stream of a key (a fight's round and whose turn it is: Battle), each key its own,
  // seeded by the seed and the key: random draws keyed by stable identity, not one sequential stream (AGENTS.md), so
  // that what one drawer does never moves another's dice (OR-6302). The empty key is the seed's own stream.
  keyed(key: string): this {
    let stream = this.streams.get(key);
    if (!stream) {
      stream = new Deem({ seed: Expressions.seed(`${this.base}|${key}`),
        stdlib: { ...Expressions.functions, ...this.overrides } });
      this.streams.set(key, stream);
    }
    this.runtime = stream;
    return this;
  }
  integer(expression: string, context: Record<string, number> = {}): number {
    const value = this.runtime.evaluate(CastingLevel.expand(expression), context);
    if (typeof value !== 'number' || !Number.isSafeInteger(value)) { throw new Error('Expected a safe integer'); }
    return value;
  }
  number(expression: string, context: Record<string, number> = {}): number {
    const value = this.runtime.evaluate(CastingLevel.expand(expression), context);
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || !Number.isSafeInteger(value)) {
      throw new Error(`Expected a nonnegative safe integer from (${expression}), got ${String(value)}`);
    }
    return value;
  }
  numberAt(key: string, expression: string, context: Record<string, number> = {}): number {
    const prior = this.runtime;
    try { return this.keyed(key).number(expression, context); }
    finally { this.runtime = prior; }
  }
  condition(expression: string, context: Record<string, number>): boolean {
    const result = this.runtime.evaluate(CastingLevel.expand(expression), context);
    if (typeof result !== 'boolean') { throw new Error(`Expected boolean from (${expression})`); }
    return result;
  }
  amount(amount: Amount, context: Record<string, number>): number {
    return this.number(amount.kind === 'literal' ? String(amount.value) : amount.expression, context);
  }
  // How much harm an amount does: a die and a weak creature's own modifier can come out below nothing (a bear mauling
  // with its strength drained), which is no harm, as a weapon's blow adds only a positive modifier (Fighting). It had
  // thrown, mid-fight, once a warrior in mail rather than plate was hit often enough for it to happen.
  harm(amount: Amount, context: Record<string, number>): number {
    return Math.max(0, this.integer(amount.kind === 'literal' ? String(amount.value) : amount.expression, context));
  }
}

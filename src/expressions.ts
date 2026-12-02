import { Deem } from 'deem';
import { FantasyRules } from './fantasy-rules';
import { CastingLevel } from './rules/casting-level';
import type { Amount } from 'kyr-lang';

export class Expressions {
  private runtime: Deem;
  private readonly base: string;
  // A stream of draws for each key it is asked under (see keyed), made when first asked.
  private readonly streams = new Map<string, Deem>();
  static seed(seed: string): number {
    let hash = 2166136261;
    for (const char of seed) { hash = Math.imul(hash ^ char.charCodeAt(0), 16777619); }
    return hash >>> 0;
  }
  constructor(seed: string) {
    this.base = seed;
    this.runtime = new Deem({ seed: Expressions.seed(seed), stdlib: FantasyRules.functions });
    this.streams.set('', this.runtime);
  }
  // Draws from here on from the stream of a key (a fight's round and whose turn it is: Battle), each key its own,
  // seeded by the seed and the key: random draws keyed by stable identity, not one sequential stream (AGENTS.md), so
  // that what one drawer does never moves another's dice (OR-6302). The empty key is the seed's own stream.
  keyed(key: string): this {
    let stream = this.streams.get(key);
    if (!stream) {
      stream = new Deem({ seed: Expressions.seed(`${this.base}|${key}`), stdlib: FantasyRules.functions });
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

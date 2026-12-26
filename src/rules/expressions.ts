import type { DeemFunc } from 'deem';
import { Draws, type Values } from './draws';
import { Fighting } from './fighting';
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
  // A stream of draws for each key it is asked under (see keyed), made when first drawn from: a fight turns to a stream
  // every turn, and most turns' are never drawn from (OR-10391).
  private readonly streams = new Map<string, Draws>();
  private key = '';
  // The key's, once it has been drawn from.
  private stream?: Draws;
  // What a seed comes to, or a seed and what is written after it (from: what the first part came to), so that a long
  // seed is read through once for all its streams.
  static seed(seed: string, from = 2166136261): number {
    let hash = from;
    for (const char of seed) { hash = Math.imul(hash ^ char.charCodeAt(0), 16777619); }
    return hash >>> 0;
  }
  private keys?: number;
  // overrides: functions this one reads otherwise than the kernel's (a forecast's dice at their mean: Tactics).
  constructor(private readonly base: string, private readonly overrides?: Record<string, DeemFunc>) {}
  // Draws from here on from the stream of a key (a fight's round and whose turn it is: Battle), each key its own,
  // seeded by the seed and the key: random draws keyed by stable identity, not one sequential stream (AGENTS.md), so
  // that what one drawer does never moves another's dice (OR-6302). The empty key is the seed's own stream.
  keyed(key: string): this {
    if (key !== this.key) { this.key = key; this.stream = undefined; }
    return this;
  }
  private get draws(): Draws { return this.stream ??= this.opened(); }
  private opened(): Draws {
    let stream = this.streams.get(this.key);
    if (!stream) {
      const seed = this.key ? Expressions.seed(this.key, this.keys ??= Expressions.seed(`${this.base}|`))
        : Expressions.seed(this.base);
      const stdlib = this.overrides ? { ...Expressions.functions, ...this.overrides } : Expressions.functions;
      stream = new Draws(seed, stdlib);
      this.streams.set(this.key, stream);
    }
    return stream;
  }
  integer(expression: string, context: Values = {}): number {
    const value = this.draws.evaluate(expression, context);
    if (typeof value !== 'number' || !Number.isSafeInteger(value)) { throw new Error('Expected a safe integer'); }
    return value;
  }
  number(expression: string, context: Values = {}): number {
    const value = this.draws.evaluate(expression, context);
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || !Number.isSafeInteger(value)) {
      throw new Error(`Expected a nonnegative safe integer from (${expression}), got ${String(value)}`);
    }
    return value;
  }
  // One draw from a key's own stream, the stream being drawn from left where it was (a dispel's check, by its casting).
  numberAt(key: string, expression: string, context: Values = {}): number {
    const prior = this.key;
    try { return this.keyed(key).number(expression, context); } finally { this.keyed(prior); }
  }
  condition(expression: string, context: Values): boolean {
    const result = this.draws.evaluate(expression, context);
    if (typeof result !== 'boolean') { throw new Error(`Expected boolean from (${expression})`); }
    return result;
  }
  amount(amount: Amount, context: Values): number {
    return this.number(amount.kind === 'literal' ? String(amount.value) : amount.expression, context);
  }
  // How much harm an amount does: a die and a weak creature's own modifier can come out below nothing (a bear mauling
  // with its strength drained), which is no harm, as a weapon's blow adds only a positive modifier (Fighting). It had
  // thrown, mid-fight, once a warrior in mail rather than plate was hit often enough for it to happen.
  harm(amount: Amount, context: Values): number {
    return Math.max(0, this.integer(amount.kind === 'literal' ? String(amount.value) : amount.expression, context));
  }
}

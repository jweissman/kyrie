import type { Operator } from 'kyr-lang';

// What a draw's key reads of an installed module: the id its entities are named under, and its seed.
export interface Seeded { id: string; seed: string }
export class RandomStreams {
  static key(seed: string, domain: string, ...identity: (string | number)[]): string {
    return JSON.stringify([seed, domain, ...identity]);
  }
  // An installed module's entity ids are re-keyed by its seed, so renaming an installation does not change its draws.
  static identity(installations: readonly Seeded[], id: string): string {
    const owner = this.owner(installations, id);
    return owner ? `${owner.seed}:${id.slice(owner.id.length + 2)}` : id;
  }
  // The installed module an entity is of, or none.
  static owner(installations: readonly Seeded[], id: string): Seeded | undefined {
    return installations.find(m => id.startsWith(`${m.id}__`));
  }
  static action(installations: readonly Seeded[], action: Operator): string {
    return JSON.stringify([action.resolve?.name, ...(action.resolve?.args ?? [action.id])
      .map(id => this.identity(installations, id))]);
  }
  // The stream for a command's draws: its act's key, and how many parts done before were that act's (CommandLedger).
  static command(seed: string, domain: string, key: string, done: { times(key: string): number }): string {
    return this.key(seed, domain, key, done.times(key));
  }
}

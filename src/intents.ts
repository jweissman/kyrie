import type { Command } from './model';

// What each creature on the other side means to do this round (Battle.declare), by its id, and the same as a record,
// for whoever reads the fight as it stands: written out again only once one of them has changed.
export class Intents {
  private readonly meant: Map<string, Command>;
  private told?: Readonly<Record<string, Command>>;
  constructor(from?: Iterable<readonly [string, Command]>) { this.meant = new Map(from); }
  get record(): Readonly<Record<string, Command>> | undefined {
    return this.meant.size ? this.told ??= Object.fromEntries(this.meant) : undefined;
  }
  [Symbol.iterator](): Iterator<[string, Command]> { return this.meant.entries(); }
  get(id: string): Command | undefined { return this.meant.get(id); }
  set(id: string, command: Command): void { this.meant.set(id, command); this.told = undefined; }
  delete(id: string): void { this.meant.delete(id); this.told = undefined; }
}

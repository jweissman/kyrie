import type { Module, ParseStorage } from 'kyr-lang';

// What a process parses, each parse written out as it is given (before its caller changes it), over the store it had.
export class ParseRecord implements ParseStorage {
  readonly kept = new Map<string, string>();
  constructor(private readonly store?: ParseStorage) {}
  get copies(): boolean | undefined { return this.store?.copies; }
  get(key: string): Module | undefined {
    const found = this.store?.get(key);
    if (found && !this.kept.has(key)) { this.kept.set(key, JSON.stringify(found)); }
    return found;
  }
  set(key: string, module: Module): void { this.kept.set(key, JSON.stringify(module)); this.store?.set(key, module); }
}

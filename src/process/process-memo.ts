import { type Module, WorldMemo } from 'kyr-lang';
import type { ProcessSource } from './process-view';

// What is worked out of processes, kept in this one place: what a module's declarations alone say, for as long as the
// module is held (never in the caches' registry, which would hold the module by its key: OR-10140), and each
// part that turns on the world, for that world. No process keeps a part of itself, which would be read by a later
// reader as nothing.
export class ProcessMemo {
  private static readonly modules = new WeakMap<Module, Map<string, unknown>>();
  // Read once for a module, by the part's name; and what was, if it has been.
  static of<T>(module: Module, part: string, read: () => T): T {
    const kept = this.modules.get(module) ?? this.modules.set(module, new Map()).get(module)!;
    if (!kept.has(part)) { kept.set(part, read()); }
    return kept.get(part) as T;
  }
  static had<T>(module: Module, part: string): T | undefined {
    return this.modules.get(module)?.get(part) as T | undefined;
  }
  // Read once for a world, as it is first asked, for whoever asks: what it read is noted again wherever it is used
  // again (WorldMemo), so that nothing the player keeps holds past a change to it.
  static once<T>({ module, world }: Pick<ProcessSource, 'module' | 'world'>, part: string, read: () => T): T {
    return this.of(module, 'worlds', () => new WorldMemo<unknown>()).of(world, part, read) as T;
  }
  // The same, carried on to the next world while nothing it read has been written there (WorldMemo's across).
  static carried<T>({ module, world }: Pick<ProcessSource, 'module' | 'world'>, part: string, read: () => T): T {
    return this.of(module, 'worlds carried', () => new WorldMemo<unknown>(true)).of(world, part, read) as T;
  }
}

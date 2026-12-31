import { type Module, WorldMemo } from 'kyr-lang';
import { ModuleMemo } from '../module-memo';
import type { ProcessSource } from './process-view';

// What is worked out of processes, kept in this one place: what a module's declarations alone say, for as long as the
// module is held (ModuleMemo), and each part that turns on the world, for that world. No process keeps a part of
// itself, which would be read by a later reader as nothing.
export class ProcessMemo {
  // Read once for a module, by the part's name; and what was, if it has been.
  static of<T>(module: object, part: string, read: () => T): T { return ModuleMemo.of(module, part, read); }
  static had<T>(module: Module, part: string): T | undefined { return ModuleMemo.had(module, part); }
  // What each of a list of a module's own (its acts, its rules) says by itself, kept with each: a module joined from
  // another holds the same ones and the join's, which alone are read (OR-13895). read: of that one, and nothing else.
  static each<X extends object, T>(part: string, list: readonly X[], read: (x: X) => T): T[] {
    return list.map(x => this.of(x, part, () => read(x)));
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

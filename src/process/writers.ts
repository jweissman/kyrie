import { type Change, type Module, type Operator, type WorldRule, WorldMade } from 'kyr-lang';
import { ProcessMemo } from './process-memo';

type Places = ReadonlyMap<string, readonly number[]>;

// A module's acts and rules by the names of what they write, each by its place in its module's list: read once for a
// module (OR-12620). Whoever asks which of them make a thing so goes through those that write of it at all, and asks
// each as before. Each such question of each aim had gone through every act and rule of the world, some three
// thousand, on the turn an aim was first followed.
export class Writers {
  // The acts that write any of these, done or failed at, or are settled in one of these ways, in the module's order.
  static acts(module: Module, names: Iterable<string>, settled: readonly string[] = []): readonly Operator[] {
    const by = ProcessMemo.of(module, 'acts by what they write', () => this.placed(module.actions.map(a =>
      [...this.names([...a.success ?? [], ...a.failure ?? []]), ...a.resolve ? [this.way(a.resolve.name)] : []])));
    return this.those(module.actions, by, [...names, ...settled.map(way => this.way(way))]);
  }
  // The rules that write any of these.
  static rules(module: Module, names: Iterable<string>): readonly WorldRule[] {
    const rules = module.rules ?? [];
    return this.those(rules, ProcessMemo.of(module, 'rules by what they write', () =>
      this.placed(rules.map(r => this.names(r.effects)))), names);
  }
  private static way(name: string): string { return `settled by ${name}`; }
  private static names(changes: readonly Change[]): string[] {
    return WorldMade.written(changes).flatMap(c => c.call ? [c.call.name] : []);
  }
  private static those<T>(all: readonly T[], by: Places, names: Iterable<string>): readonly T[] {
    const at = new Set([...names].flatMap(name => by.get(name) ?? []));
    return [...at].sort((a, b) => a - b).map(n => all[n]!);
  }
  private static placed(each: readonly (readonly string[])[]): Places {
    const by = new Map<string, number[]>();
    each.forEach((names, n) => { for (const name of new Set(names)) {
      const some = by.get(name);
      if (some) { some.push(n); } else { by.set(name, [n]); }
    } });
    return by;
  }
}

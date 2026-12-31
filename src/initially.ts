import type { Module } from 'kyr-lang';
import { ModuleMemo } from './module-memo';

type Said = Module['initial'][number];

// What a module says of its world as it is made, by the name of what is said: one pass over all of it, some thirty
// thousand in a drawn country, for whoever asks after a name. Each had gone through them all for the few it wanted, and
// again for every module that joined (OR-13895).
export class Initially {
  static named(module: Module, name: string): readonly Said[] { return this.by(module).get(name) ?? []; }
  static says(module: Module, name: string): boolean { return this.by(module).has(name); }
  private static by(module: Module): ReadonlyMap<string, Said[]> {
    const { initial } = module, kept = ModuleMemo.of(module, 'initially', () => ({ size: 0, by: new Map<string, Said[]>() }));
    for (; kept.size < initial.length; kept.size++) {
      const said = initial[kept.size]!, some = kept.by.get(said.call.name);
      if (some) { some.push(said); } else { kept.by.set(said.call.name, [said]); }
    }
    return kept.by;
  }
}

import type { Module } from 'kyr-lang';
import { StoryChecks, type Finding } from './story-checks';

// A finding over several worlds: how many of those that have the thing it is so of.
export interface Tallied extends Finding { so: number; of: number }

// What was found in each of several worlds, together. A thing's id is the same in every world that has it, but one a
// country's generator wrote (region__s3_enc_unmask) for whichever of its places it is of: those are taken together.
export class StoryTally {
  private readonly having = new Map<string, number>();
  private readonly found = new Map<string, Finding & { so: number }>();
  add(module: Module, findings: readonly Finding[]): void {
    for (const id of [module.entities, module.actions, module.rules ?? [], module.observations ?? [],
      module.objectives ?? []].flatMap(all => all.map(x => x.id))) {
      const key = StoryTally.thing(id);
      this.having.set(key, (this.having.get(key) ?? 0) + 1);
    }
    for (const f of findings) {
      const key = `${f.check} ${f.id}`, had = this.found.get(key);
      this.found.set(key, { ...f, outside: !!f.outside && (had?.outside ?? true), so: (had?.so ?? 0) + 1 });
    }
  }
  all(): Tallied[] {
    const order = Object.keys(StoryChecks.kinds), so = new Map<string, number>();
    for (const f of this.found.values()) {
      const key = `${f.check} ${StoryTally.thing(f.id)}`;
      so.set(key, (so.get(key) ?? 0) + f.so);
    }
    return [...this.found.values()].map(f => ({ ...f, so: so.get(`${f.check} ${StoryTally.thing(f.id)}`)!,
      of: this.having.get(StoryTally.thing(f.id)) ?? 0 }))
      .sort((a, b) => order.indexOf(a.check) - order.indexOf(b.check) || a.id.localeCompare(b.id));
  }
  // The findings to be told: not what waits on how a world was made, nor, of what a generator wrote, a part that is
  // sound in another of its places, or that only one place has.
  standing(): Tallied[] {
    return this.all().filter(f => !f.outside && (!f.id.replace(/^line:/, '').startsWith('region__')
      || StoryTally.placed.has(f.check) || (f.of > 1 && f.so === f.of)));
  }
  // Checks of where a thing stands, which each place answers for by itself.
  private static readonly placed: ReadonlySet<string> = new Set(['place', 'wonder', 'unmet', 'unsigned']);
  private static thing(id: string): string {
    const own = id.replace(/^line:/, '').replace(/#.*$/, '');
    return own.startsWith('region__') ? own.replace(/_([a-z]{1,2})\d+/g, '_$1*') : own;
  }
}

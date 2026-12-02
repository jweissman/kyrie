import { describe, expect, it } from 'bun:test';
import type { Module } from 'kyr-lang';
import { JoinedCheck } from '../../src/campaign/joined-check';

// What a module joined and not yet checked holds of the worlds before it (OR-7126): the nearest checked module it was
// joined from, never the chain of those joined between, each a world's lists, which a walk that joins at every step and
// checks at none had kept to its end (the heap a turn kept 921 -> 1980 KB, from 70ed7edf1).
const empty = (id: string): Module => ({ id, entities: [], kinds: [], relations: [], measures: [], queries: [],
  rules: [], observations: [], objectives: [], pursuits: [], initial: [], actions: [] } as unknown as Module);
describe('a module joined and not yet checked', () => {
  it('holds the checked module it was joined from, and lets go of those joined between', () => {
    const checked = empty('checked');
    (JoinedCheck as unknown as { checked: WeakSet<Module> }).checked.add(checked);
    const between: WeakRef<Module>[] = [];
    let last = checked;
    const join = () => {
      for (let i = 0; i < 20; i++) {
        const next = { ...empty(`m${i}`), entities: new Array(1000).fill({ id: 'x' }) } as Module;
        JoinedCheck.joined(next, last);
        if (i < 19) { between.push(new WeakRef(next)); }
        last = next;
      }
      return last;
    };
    const kept = join();
    Bun.gc(true);
    expect(between.filter(r => r.deref()).length).toBe(0);
    const bases = (JoinedCheck as unknown as { bases: WeakMap<Module, WeakRef<Module>> }).bases;
    expect(bases.get(kept)?.deref()).toBe(checked);
  });
});

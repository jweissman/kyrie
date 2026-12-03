import type { Module } from 'kyr-lang';
import { JoinedCheck } from '../../src/campaign/joined-check';

// The walk of test/small/joined-check-held, in a worker of its own: a heap of its own, so that what the lane's process
// has run before it (the third shard of 765 files) cannot keep one of the modules by a stale word that a conservative
// collection reads as a reference (two of nineteen were kept so, in wiring-1203's test/small, and none alone).
declare const self: Worker;
const empty = (id: string): Module => ({ id, entities: [], kinds: [], relations: [], measures: [], queries: [],
  rules: [], observations: [], objectives: [], pursuits: [], initial: [], actions: [] } as unknown as Module);
const checked = empty('checked');
(JoinedCheck as unknown as { checked: WeakSet<Module> }).checked.add(checked);
const between: WeakRef<Module>[] = [];
const join = () => {
  let last = checked;
  for (let i = 0; i < 20; i++) {
    const next = { ...empty(`m${i}`), entities: new Array(1000).fill({ id: 'x' }) } as Module;
    JoinedCheck.joined(next, last);
    if (i < 19) { between.push(new WeakRef(next)); }
    last = next;
  }
  return last;
};
const kept = join();
// Collected after the job that made them has ended: a WeakRef keeps its target until then.
await Bun.sleep(0);
Bun.gc(true);
const bases = (JoinedCheck as unknown as { bases: WeakMap<Module, WeakRef<Module>> }).bases;
self.postMessage({ kept: between.filter(r => r.deref()).length, base: bases.get(kept)?.deref() === checked });

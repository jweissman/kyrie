import { AsyncLocalStorage } from 'node:async_hooks';
import { Costs, type Cost, type Stage, type Tally } from '../../src/costs';

// What a piece of work alone cost (Costs.scope): every note made in its own async context, its awaits and the timers
// it set among them, and none made by work another spec left running in the process (a world composed by the spec
// before, finishing while this one waited, had been charged to a probe that composes none: feat-told, CI's shard).
export class CostScope {
  private static readonly store = new AsyncLocalStorage<Map<Stage, Cost>>();
  static {
    Costs.scope = () => CostScope.store.getStore();
  }
  static async of<T>(work: () => Promise<T>): Promise<{ value: T; costs: Tally }> {
    const own = new Map<Stage, Cost>(), value = await this.store.run(own, work);
    return { value, costs: Object.fromEntries(own) };
  }
}

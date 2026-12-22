import type { Observation, Predicate } from 'kyr-lang';
import { WayBars } from '../process';

// Why a way that opens only while something holds is shut (WayBars.opened), told beside it while it is kept shut.
export class ShutWays {
  static why(o: Observation | undefined): boolean {
    return o?.anchor === 'beside' && this.waits(o.when, o.place);
  }
  // Whether it is told once: why a way is shut, or how a thing in a state its author named `shut` looks (still by its
  // state's name: every state that blocks a way would be told once by blocksWhen, and a hundred others are told again).
  static once(id: string, o: Observation | undefined): boolean { return this.why(o) || /__shut$/.test(id); }
  private static waits(p: Predicate, way: string): boolean {
    return p.kind === 'and' ? this.waits(p.left, way) || this.waits(p.right, way)
      : p.kind === 'call' && p.name === WayBars.shut && p.args[0] === way;
  }
}

import { heapStats } from 'bun:jsc';

// The engine's own code as it stands compiled in the heap: a function is compiled as a walk first reaches it and kept,
// so that what a walk "keeps a turn" had held the program's reach as well as the world's growth. Of the 72 MB the
// warrior's walk kept on 27 December, 29 were code (4477 functions), and each branch that gave the engine more to do
// raised the reading, 1132 to 1389 KB in a day, with the world's own share all but still (OR-12538). Counted where the
// heap is read, and sized once, by a snapshot: the mean of every function's then. The engine keeps a snapshot once
// made, and goes through it at every collection after: the same work took nine times as long, and the lane, whose first
// walk had made one, was cut off at twenty minutes where it had taken eight (OR-12851). So it is made last of all, with
// nothing left to time.
interface Snapshot { nodes: number[]; nodeClassNames: string[] }
export class CompiledCode {
  private static readonly kind = 'FunctionCodeBlock';
  static count(): number { return heapStats().objectTypeCounts[this.kind] ?? 0; }
  // The bytes a function's code takes, on the mean, now. A node is four numbers: its id, size, class and flags.
  static mean(): number {
    const { nodes, nodeClassNames } = Bun.generateHeapSnapshot() as unknown as Snapshot;
    const at = nodeClassNames.indexOf(this.kind);
    let bytes = 0, n = 0;
    for (let i = 0; i < nodes.length; i += 4) { if (nodes[i + 2] === at) { bytes += nodes[i + 1]!; n++; } }
    return n ? bytes / n : 0;
  }
}

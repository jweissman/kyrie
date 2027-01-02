import '../../src/boot/preload';
import type { Plays } from './hall-hand';
import { HallRuns } from './hall-runs';

// How one run went, in short.
export interface Went { key: string; seconds: number; level: number; fell: number }
// What one worker is to play: which runs, by which hand, in which kind of hall, and for how long at the most.
interface Asked { keys: readonly string[]; plays: Plays; kind: string; longest: number }

// Whole runs side by side, each worker with a share of them (OR-14410): what each run comes to is its key's alone, and
// so is the same as if they had been played one after another.
export class HallAside {
  // So many at once, each of which loads the rules and the hall for itself.
  private static readonly workers = 4;
  static async played({ keys, ...asked }: Asked): Promise<Went[]> {
    const { workers } = this;
    const shares = Array.from({ length: workers }, (_, n) => keys.filter((_key, i) => i % workers === n));
    const all = await Promise.all(shares.filter(s => s.length).map(share => this.share({ ...asked, keys: share })));
    return all.flat();
  }
  private static async share(asked: Asked): Promise<Went[]> {
    const one = Bun.spawn([process.execPath, import.meta.path, JSON.stringify(asked)],
      { stdout: 'pipe', stderr: 'inherit' });
    const [told, exit] = await Promise.all([new Response(one.stdout).text(), one.exited]);
    if (exit) { throw new Error(`The runs ${asked.keys.join(', ')} ended with ${exit}`); }
    return JSON.parse(told) as Went[];
  }
  static start(told: string): void {
    const { keys, plays, kind, longest } = JSON.parse(told) as Asked;
    HallRuns.in(kind);
    console.log(JSON.stringify(keys.map((key): Went => {
      const { seconds, level, fell } = HallRuns.played(key, plays, undefined, longest);
      return { key, seconds, level, fell };
    })));
  }
}
if (import.meta.main) { HallAside.start(process.argv[2]!); }

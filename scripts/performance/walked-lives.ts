#!/usr/bin/env bun
// Lives that walk: the golden walk played by several lives one after another in one process, each let go before the
// next begins, and the heap read through each walk (OR-2050, the retention map's plateau). A turn's retention is read
// across lives, not within one: the first walk's climb is the process warming (code compiled, bounded caches filled,
// a module's indexes built once), and only what each later life adds is kept for good. A life let go may stay on the
// heap until the next begins (the optimizing JIT's roots, OR-1740), so a life is read let go after the next has begun.
//   scripts/machine/heavy.sh bun scripts/performance/walked-lives.ts [--lives 3]
import '../../src/boot/preload';
import { gcAndSweep, heapStats } from 'bun:jsc';
import { PlayTool } from '../../src/cli/play-tool';
import { Runner } from '../../src/cli/runner';
import { AsMeant } from '../../test/support/as-meant';
import { GoldenWalk } from '../../test/support/golden-walk';

class WalkedLives {
  static async mb(): Promise<number> {
    await Bun.sleep(1); gcAndSweep(); return Math.round(heapStats().heapSize / 1048576);
  }
  // One life begun and walked, the heap read at its first turn, every twenty and its last.
  static async walk(): Promise<number[]> {
    const { journey } = await PlayTool.start(PlayTool.parse(GoldenWalk.args()));
    const r = new Runner(journey.session), lines = GoldenWalk.lines(), read: number[] = [];
    r.said();
    for (let i = 0; i < lines.length; i++) {
      await AsMeant.ask(r, lines[i]!);
      if (i === 0 || i % 20 === 19 || i === lines.length - 1) { read.push(await this.mb()); }
    }
    return read;
  }
  static async main(args: string[]): Promise<void> {
    const lives = Number(/^--lives=?(\d+)$/.exec(args.join('='))?.[1] ?? 3), ends: number[] = [];
    console.log(`before any life: ${await this.mb()} MB`);
    for (let n = 1; n <= lives; n++) {
      const read = await this.walk();
      ends.push(read[read.length - 1]!);
      console.log(`life ${n}: ${read.join(' → ')} MB over ${GoldenWalk.lines().length} turns`);
    }
    const drift = ends.slice(1).map((e, i) => e - ends[i]!);
    console.log(`the plateau: ${ends.join(', ')} MB at each life's end; kept for good by each later life: `
      + `${drift.join(', ')} MB; rss ${Math.round(process.memoryUsage().rss / 1048576)} MB`);
  }
}
await WalkedLives.main(process.argv.slice(2));

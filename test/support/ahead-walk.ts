// The page's Set out now on a seed, through its engine's host (EngineHost) as the worker answers it: the country drawn
// ahead, Set out now's frame, then a few acts each as the page performs the first it offers; each frame as JSON, its
// timing taken off (how long a step took is no part of what it says). --dir: the worlds made ahead there are taken up
// (EngineAhead; scripts/site-snapshots.ts made them). test/engine-ahead compares the two, each in a process of its own.
//   bun test/support/ahead-walk.ts <seed> [--dir <dir>] [--acts 6]
import '../../src/canon/setting-install';
import '../../src/paintings/presentation-install';
import { Costs } from '../../src/costs';
import { StartSnapshotFiles } from '../../src/cli/start-snapshot-files';
import { EngineAhead } from '../../web/engine/engine-ahead';
import { EngineHost } from '../../web/engine/engine-host';
import { Walked } from './walked';
import type { Frame } from '../../src/creation/protocol';
import { PlayerView } from '../../src/presentation/player-view';

export class AheadWalk {
  static async walked(seed: string, dir?: string, acts = 6): Promise<{ took: boolean; ms: number; frames: string[] }> {
    if (dir) { EngineAhead.store = StartSnapshotFiles.plain(dir, StartSnapshotFiles.hash(process.cwd())); }
    const host = new EngineHost(() => undefined), mark = Costs.mark(), t0 = performance.now();
    await host.handle({ kind: 'ahead', seed });
    await host.handle({ kind: 'world', seed });
    await host.handle({ kind: 'creation' });
    let frame = await host.handle({ kind: 'set-out', rolled: true }) as Frame;
    const ms = Math.round(performance.now() - t0), took = !Costs.since(mark).world, frames = [this.said(frame)];
    for (let n = 0; n < acts && frame.screen.running; n++) {
      const offered = PlayerView.choices(host.played!.campaign), row = offered[(n * 7) % Math.max(1, offered.length)];
      if (!row) { break; }
      frame = await Walked.fought(host, row.choice.id);
      frames.push(`${row.choice.id} -> ${this.said(frame)}`);
    }
    return { took, ms, frames };
  }
  static said(frame: Frame): string { return JSON.stringify({ ...frame, timing: undefined }); }
}
if (import.meta.main) {
  const args = process.argv.slice(2), dir = args.indexOf('--dir'), acts = args.indexOf('--acts');
  console.log(JSON.stringify(await AheadWalk.walked(args[0]!, dir >= 0 ? args[dir + 1] : undefined,
    acts >= 0 ? Number(args[acts + 1]) : 6)));
}

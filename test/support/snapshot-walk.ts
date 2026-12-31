// The golden walk's first lines played from its start (StartSnapshots, OR-2710): drawn in this process, or taken up
// from the snapshot kept in a directory (--dir), as a new process takes it; each line's answer and the game's digest
// after it, as JSON (test/start-snapshot-world compares the two, each in a process of its own).
//   bun test/support/snapshot-walk.ts <lines> [--dir <dir>] [--keep]
import '../../src/boot/preload';
import { Costs } from '../../src/costs';
import { PlayTool } from '../../src/cli/play-tool';
import { Runner } from '../../src/cli/runner';
import { StartSnapshotFiles } from '../../src/cli/start-snapshot-files';
import { Digest } from '../../src/session/digest';
import { StartSnapshots } from '../../src/session/start-snapshots';
import { AsMeant } from './as-meant';
import { GoldenWalk } from './golden-walk';

export class SnapshotWalk {
  static async walked(lines: number, dir?: string, keep = false): Promise<{ took: boolean; said: string[] }> {
    const store = dir ? StartSnapshotFiles.open(process.cwd(), dir) : undefined, mark = Costs.mark();
    if (store && !keep) { StartSnapshots.store = store; }
    const o = PlayTool.parse(GoldenWalk.args()), { journey } = await PlayTool.start(o);
    // Taken up, no world was drawn for it.
    const took = !Costs.since(mark).world;
    // Kept before anything is told: --earned is done after the start, and is not of it (PlayTool.ask).
    if (store && keep) { await StartSnapshots.keep(PlayTool.ask(o), journey.session, store); }
    const r = new Runner(journey.session), said = [JSON.stringify(r.said())];
    for (const line of GoldenWalk.lines().slice(0, lines)) {
      said.push(`${line} -> ${JSON.stringify(await AsMeant.ask(r, line))} @ ${Digest.of(journey.session.campaign)}`);
    }
    return { took, said };
  }
  static flag(args: string[], name: string): string | undefined {
    const i = args.indexOf(name);
    return i >= 0 ? args[i + 1] : undefined;
  }
}
if (import.meta.main) {
  const args = process.argv.slice(2);
  console.log(JSON.stringify(await SnapshotWalk.walked(Number(args[0] ?? 12), SnapshotWalk.flag(args, '--dir'),
    args.includes('--keep'))));
}

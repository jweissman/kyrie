// The page's Set out now on a seed, through its engine's host (EngineHost) as the worker answers it: the country drawn
// ahead, Set out now's frame, then a few acts each as the page performs the first it offers; each frame as JSON, its
// timing taken off (how long a step took is no part of what it says). --dir: the worlds made ahead there are taken up
// (EngineAhead; scripts/site-snapshots.ts made them). test/engine-ahead compares the two, each in a process of its own.
// --made: a life made at creation instead (the rolled life renamed, so no start was kept for it): with --dir, it comes
// into the seed's country kept beside its start (EngineStarts.countryStore, OR-7850), not one drawn again.
//   bun test/support/ahead-walk.ts <seed> [--dir <dir>] [--acts 6] [--made]
import { Costs } from '../../src/costs';
import { StartSnapshotFiles } from '../../src/cli/start-snapshot-files';
import { EngineAhead } from '../../web/engine/engine-ahead';
import { EngineHost } from '../../web/engine/engine-host';
import { EngineStarts } from '../../web/engine/engine-starts';
import { EngineCreation } from '../../web/engine/engine-creation';
import { Creation } from '../../web/engine/creation';
import type { Setting } from '../../src/creation/protocol';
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
    const ms = Math.round(performance.now() - t0), took = !Costs.since(mark).world;
    // What the world held through its first frame, taken up by the session's own first step: before that frame where
    // the world was made ahead (SiteSnapshots), after it where it is drawn. The frame is the same, and the game after.
    await host.played!.soon();
    const frames = [this.said({ ...frame, transcript: host.played!.transcript, screen: this.unindexed(frame.screen) })];
    for (let n = 0; n < acts && frame.screen.running; n++) {
      const offered = PlayerView.choices(host.played!.campaign), row = offered[(n * 7) % Math.max(1, offered.length)];
      if (!row) { break; }
      frame = await Walked.fought(host, row.choice.id);
      frames.push(`${row.choice.id} -> ${this.said(frame)}`);
    }
    return { took, ms, frames };
  }
  // A life made at creation for the seed: its country drawn, or taken up as kept beside the seed's start (--dir).
  static async made(seed: string, dir?: string): Promise<{ drawn: boolean; kept: boolean; ms: number; frame: string }> {
    if (dir) {
      const store = StartSnapshotFiles.plain(dir, StartSnapshotFiles.hash(process.cwd()));
      EngineAhead.store = store; EngineStarts.countryStore = store;
    }
    const host = new EngineHost(() => undefined), creation = new EngineCreation();
    const setting = await host.handle({ kind: 'world', seed }) as Setting;
    creation.begun(setting, { campaign: Creation.generated, seed });
    const r = creation.rolled(), party = r.party.map(m => ({ ...m, name: 'Ottilie' }));
    const mark = Costs.mark(), t0 = performance.now();
    const frame = await host.handle({ kind: 'begin', ...r, party }) as Frame;
    const ms = Math.round(performance.now() - t0), c = Costs.since(mark);
    return { drawn: !!c.drawing, kept: (c.country?.ms ?? 0) > 20, ms, frame: this.said(frame) };
  }
  // Without the map's index of which hex each place lies in (region.within), which nobody is shown: in the first frame
  // of a world made ahead it already has the places the session's first step takes up (the raiders' hold, across the
  // country from the road a life now begins on), and in a world drawn, from its second frame on.
  private static unindexed(screen: Frame['screen']): Frame['screen'] {
    return screen.region ? { ...screen, region: { ...screen.region, within: {} } } : screen;
  }
  static said(frame: Frame): string { return JSON.stringify({ ...frame, timing: undefined }); }
}
if (import.meta.main) {
  const args = process.argv.slice(2), dir = args.indexOf('--dir'), acts = args.indexOf('--acts');
  const at = dir >= 0 ? args[dir + 1] : undefined;
  console.log(JSON.stringify(args.includes('--made') ? await AheadWalk.made(args[0]!, at)
    : await AheadWalk.walked(args[0]!, at, acts >= 0 ? Number(args[acts + 1]) : 6)));
}

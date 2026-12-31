// The golden walk played through the runner twice, once sending each row's grounded act with its id (the
// coordinator's way, OR-8696) and once its id alone, the steps (commands, digests) and every turn said compared; and,
// over every frame of it, whether any row's id is an offered act's own id for another act (which would make taking a
// command as an act first find another act than its row). A one-off measure for coord-1219.
import '../src/boot/preload';
import { PlayTool } from '../src/cli/play-tool';
import { Runner } from '../src/cli/runner';
import { PlaySession } from '../src/session/play-session';
import { PlayerFrame } from '../src/presentation/player-frame';
import { PlayerView } from '../src/presentation/player-view';
import { CommandCoordinator } from '../src/session/command-coordinator';
import { AsMeant } from '../test/support/as-meant';
import { GoldenWalk } from '../test/support/golden-walk';

const command = PlaySession.prototype.command;
class CoordinatorWalk {
  static sending = true;
  static command(this: PlaySession, ...[given, ctl]: Parameters<PlaySession['command']>) {
    const { act, ...rest } = given;
    return command.call(this, CoordinatorWalk.sending && act ? { ...rest, act } : rest, ctl);
  }
static async walk(sending: boolean, n: number) {
  CoordinatorWalk.sending = sending; PlaySession.prototype.command = CoordinatorWalk.command;
  const { journey } = await PlayTool.start(PlayTool.parse(GoldenWalk.args()));
  const r = new Runner(journey.session), said: string[] = [];
  let rows = 0, collide = 0, frame = 0, act = 0, viaFrame = 0;
  for (const line of GoldenWalk.lines().slice(0, n)) {
    if (!sending) {
      const c = journey.session.campaign, f = PlayerFrame.of(c), offered = new Map(c.offered().map(a => [a.id, a]));
      for (const row of f.rows) {
        rows++;
        if (offered.has(row.choice.id) && row.choice.id !== row.action.id) { collide++; }
        // A command's act resolved: through the frame (its id), as before, and as the act itself.
        let t = performance.now(); PlayerView.resolve(c, row.choice.id); viaFrame += performance.now() - t;
        t = performance.now(); CommandCoordinator.act(c, row.choice.id, row.action.id); act += performance.now() - t;
        frame++;
      }
    }
    said.push(JSON.stringify(await AsMeant.ask(r, line)));
  }
  PlaySession.prototype.command = command;
  const resolve = journey.session.receipts.map(x => x.timings.resolve).filter(x => x > 0).sort((x, y) => x - y);
  return { steps: journey.session.transcript.steps, said, rows, collide, frame, act, viaFrame, resolve };
}
}
const n = Number(process.argv[2] ?? 1e9);
const a = await CoordinatorWalk.walk(false, n), b = await CoordinatorWalk.walk(true, n);
const same = JSON.stringify(a.steps) === JSON.stringify(b.steps);
const sameSaid = JSON.stringify(a.said) === JSON.stringify(b.said);
const diff = a.said.findIndex((s, i) => s !== b.said[i]);
console.log(JSON.stringify({ lines: a.said.length, steps: a.steps.length, sameSteps: same, sameSaid, firstDiff: diff,
  rows: a.rows, collisions: a.collide, resolveViaRowMeanUs: Math.round(a.viaFrame / a.frame * 1000),
  resolveByActMeanUs: Math.round(a.act / a.frame * 1000),
  sessionResolveMs: [a, b].map(w => ({ median: w.resolve[w.resolve.length >> 1]?.toFixed(3),
    total: w.resolve.reduce((x, y) => x + y, 0).toFixed(1), n: w.resolve.length })) }));
if (diff >= 0) { console.log(a.said[diff]?.slice(0, 600)); console.log(b.said[diff]?.slice(0, 600)); }

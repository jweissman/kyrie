import '../../src/boot/preload';
import type { Frame, Message } from '../../src/creation/protocol';
import { PendingPlacements } from '../../src/campaign/pending-placements';
import { Digest } from '../../src/session/digest';
import type { PlaySession } from '../../src/session/play-session';
import { GoldFollower } from '../../test/support/gold-follower';
import { EngineHost } from '../../web/engine/engine-host';
import { type Pace, type Pressed, type PressedMeasure, PressedMeasures, type World } from './pressed-measures';
import { SteadyReckoning } from './steady-reckoning';
import type { Reading } from './walk-timings';

// The first four presses of a new life, each as the page sends it to its host (OR-14009). The walk's `first` and
// `atOnce` (scripts/quality/walk-timings.ts) take up all that a world held back before their first act, and since
// OR-13897 no press does: it waits for what the place it is made in and the place it goes to hold. So neither could say
// that a press had come to wait for less, or for more. They stay as they are, beside this.
// A life is begun by the page's own requests, and pressed four times by the row its page leads with
// (GoldFollower.pick), the same four commands in three ways:
//   atOnce   each press as soon as the frame before it is there
//   read     each after a reader's pause, in which the page's host takes up what it does
//   whole    the first after all that the world held back is in, the far places too: what a press costs by itself
// Of each press: how long until its frame is there (ms), what of that the frame was (its screen and its telling, by the
// host's own account), and how much of the world was still held back when it came. The rows of every page and the
// record at the end are the same in all three, and a life whose are not is counted (pressedUnlike): a press answered
// sooner with another page is no gain. What the gate holds of them: scripts/quality/pressed-measures.ts.
//   bun scripts/quality/first-presses.ts [s0|kite|a1 …] [--rounds=3]
interface Press { ms: number; frame: number; held: number }
interface Life { presses: Press[]; commands: string[]; labels: string[]; rows: string[]; record: string }

export class FirstPresses {
  static readonly presses = 4;
  static readonly rounds = 3;   // each way first in one of them
  // A reader's pause before each press, in ms.
  static readonly pause = 1500;
  // The three ways in turn, each round begun by another, so that none is always the first in a cold process or the last
  // in a warm one.
  static order(round: number): Pace[] {
    const { paces } = PressedMeasures;
    return paces.map((_, i) => paces[(i + round) % paces.length]!);
  }
  // In a process of its own, as a page's worker is: after the gate's walk the engine is warm.
  static spawned(): Record<PressedMeasure, Reading> {
    const r = Bun.spawnSync(['bun', import.meta.path], { stderr: 'inherit' });
    if (r.exitCode) { throw new Error(`FirstPresses failed (${r.exitCode})`); }
    const all = r.stdout.toString().trim().split('\n').map(l => JSON.parse(l) as Pressed);
    for (const p of all) { console.log(`first presses: ${JSON.stringify(p)}`); }
    return PressedMeasures.read(all);
  }

  static async played(world: World, rounds = this.rounds): Promise<Pressed> {
    const lives: Record<Pace, Life[]> = { atOnce: [], read: [], whole: [] }, unlike: string[] = [], by: number[] = [];
    let first: Life | undefined;
    EngineHost.keeps = true;   // as the page's host does, between a frame and the next press
    for (let i = 0; i < SteadyReckoning.runs; i++) { SteadyReckoning.worked(); }
    for (let round = 0; round < rounds; round++) {
      for (const pace of this.order(round)) {
        const life = await this.life(world, pace, first?.commands), other = first && this.unlike(first, life);
        if (other) { unlike.push(`${world}, ${pace}, round ${round + 1}: ${other}`); }
        first ??= life;
        lives[pace].push(life);
        by.push(SteadyReckoning.timed());
      }
    }
    return { world, labels: first!.labels, rounds, by: Math.round(100 * Math.min(...by)) / 100, unlike,
      ways: this.ways(lives) };
  }
  private static ways(lives: Record<Pace, Life[]>): Pressed['ways'] {
    const { spread, paces } = PressedMeasures;
    return Object.fromEntries(paces.map(p => [p, lives[p][0]!.presses.map((_, i) => {
      const at = lives[p].map(l => l.presses[i]!);
      return { ms: spread(at.map(x => x.ms)), frame: spread(at.map(x => x.frame)),
        held: Math.max(...at.map(x => x.held)) };
    })])) as Pressed['ways'];
  }
  // What another life has that the first had not: the rows of a page, or the game at the end; whatever was held back on
  // the way, neither may differ.
  static unlike(a: Pick<Life, 'rows' | 'record'>, b: Pick<Life, 'rows' | 'record'>): string | undefined {
    const at = a.rows.findIndex((r, i) => r !== b.rows[i]);
    return at >= 0 ? `the page after press ${at} has other rows\n${a.rows[at]}\n${b.rows[at]}`
      : a.record !== b.record ? 'the record is another\'s' : undefined;
  }

  // One life, begun as the page begins one and pressed: the commands of a life pressed before, or what each page leads
  // with where this is the first.
  private static async life(world: string, pace: Pace, commands?: readonly string[]): Promise<Life> {
    const host: EngineHost = new EngineHost((m: Message) => {
      if (m.kind === 'frame' && m.frame.combat) { setTimeout(() => void host.handle({ kind: 'fight', through: true }), 0); }
    });
    await host.handle({ kind: 'world', seed: world });
    await host.handle({ kind: 'creation' });
    let frame = await host.handle({ kind: 'set-out', rolled: true }) as Frame;
    if (pace === 'whole') { await this.whole(host); }
    const out: Life = { presses: [], commands: [], labels: [], rows: [this.rows(frame)], record: '' };
    for (let i = 0; i < this.presses; i++) {
      // A row that opens the map at a place asks nothing of the host: what does is the journey there, set out on.
      const row = GoldFollower.pick(frame), led = row?.command?.replace(/^view:map:/, 'travel:');
      const command = commands?.[i] ?? led;
      if (!command) { throw new Error(`${world}: nothing leads on after ${i} presses`); }
      if (pace === 'read') { await Bun.sleep(this.pause); }
      const t = performance.now();
      frame = await host.handle(command.startsWith('travel:') ? { kind: 'travel', destination: command.slice(7) }
        : { kind: 'perform', command }) as Frame;
      const ms = performance.now() - t, { screen = 0, narrative = 0 } = frame.timing ?? {};
      out.presses.push({ ms, frame: screen + narrative, held: PendingPlacements.soon(host.played!.campaign).length });
      out.commands.push(command); out.labels.push(row?.label ?? command); out.rows.push(this.rows(frame));
    }
    await this.whole(host);
    out.record = this.record(host.played!);
    await host.letGo();
    return out;
  }
  // All that the world held back in, what waited through the first frame and then the rest, far off or held to its day.
  // At a life's end too: a host that has read ahead has more of it in than one pressed at once, and neither has less of
  // the game.
  private static async whole(host: EngineHost): Promise<void> {
    await host.handle({ kind: 'idle' });
    const session = host.played!;
    await session.soon();
    const held = PendingPlacements.held(session.campaign).map(p => p.id);
    if (held.length) { await session.command({ key: `take-up:${held.join(',')}` }); }
  }
  // Every row the page's question draws: what it says, what it does and how it is marked.
  private static rows(f: Frame): string {
    return JSON.stringify([f.screen.place.id, ...GoldFollower.rows(f)
      .map(({ row, tone }) => [row.label, row.command, row.note, tone])]);
  }
  // What was done, and the game it came to. What was taken up between is no act of the player's.
  private static record(s: PlaySession): string {
    const acts = s.transcript.steps.map(x => x.command).filter(c => !c.startsWith('take-up:'));
    return JSON.stringify([acts, Digest.of(s.campaign)]);
  }
}

if (import.meta.main) {
  const asked = PressedMeasures.worlds.filter(w => process.argv.includes(w));
  const rounds = Number(process.argv.find(a => a.startsWith('--rounds='))?.slice(9) ?? FirstPresses.rounds);
  for (const w of asked.length ? asked : PressedMeasures.worlds) {
    console.log(JSON.stringify(await FirstPresses.played(w, rounds)));
  }
  process.exit(0);
}

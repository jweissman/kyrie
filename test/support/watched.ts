import { appendFileSync } from 'node:fs';
import { PlaySession } from '../../src/session/play-session';
import { PlayerView } from '../../src/presentation/player-view';
import { ScreenModel } from '../../src/ui/screen-model';
import type { Campaign } from '../../src/campaign/campaign';
import { ToldContract } from './told-contract';

// The telling's contract (ToldContract, OR-10066) held at every press any spec makes, and not at a few walks' alone:
// preloaded where asked for, it stands round the one way a client acts (PlaySession.command), reads the page before
// the press and after it, and writes a line for each breach and one for each spec's presses. It watches and no more:
// what it finds fails nothing, a fault of its own is written as one, and the spec's answer is the session's. Summed
// by scripts/watched.ts. A press costs two pages more, so a spec that counts what is read or timed is not watched
// with sense: the run is one of its own, whose own passes and failures are not read.
//   KYRIE_WATCH=<file> bun test --preload ./test/support/watched.ts <specs>; bun scripts/watched.ts <file>
export interface Watched { spec: string; world: string; presses?: number; kind?: string; act?: string; said?: string;
  fault?: string }
export class Watching {
  private static readonly games = new WeakMap<Campaign, ToldContract>();
  private static readonly out = process.env.KYRIE_WATCH;
  static begin(): void {
    if (!this.out) { return; }
    const carried = Object.getOwnPropertyDescriptor(PlaySession.prototype, 'command')!.value as PlaySession['command'];
    PlaySession.prototype.command = async function command(this: PlaySession, given, controller) {
      // A journey's legs are told as the journey is, at its end.
      if (typeof given.movement === 'object') { return carried.call(this, given, controller); }
      const c = this.campaign, contract = Watching.contract(c), before = Watching.sure(c, () => {
        contract.before(ScreenModel.build(c));
        return { from: c.history.length, snapshot: PlayerView.observe(c) };
      });
      const done = await carried.call(this, given, controller);
      if (before) {
        Watching.sure(c, () => {
          const found = contract.turn(c, { ...before, screen: ScreenModel.build(c) });
          Watching.write(c, { presses: 1 });
          for (const b of found) { Watching.write(c, { kind: b.kind, act: b.act, said: ToldContract.said(b) }); }
        });
      }
      return done;
    };
  }
  private static contract(c: Campaign): ToldContract {
    const kept = this.games.get(c) ?? new ToldContract();
    this.games.set(c, kept);
    return kept;
  }
  private static sure<T>(c: Campaign, read: () => T): T | undefined {
    try { return read(); } catch (e) {
      this.write(c, { fault: String((e as Error).message ?? e).slice(0, 300) });
      return undefined;
    }
  }
  private static write(c: Campaign, line: Partial<Watched>): void {
    const spec = Bun.main.replace(`${process.cwd()}/`, '');
    appendFileSync(this.out!, `${JSON.stringify({ spec, world: c.module.id, ...line })}\n`);
  }
}
Watching.begin();

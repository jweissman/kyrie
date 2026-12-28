import type { Battle } from '../../src/battle';
import { StandingAhead } from '../../src/campaign/standing-ahead';
import type { PlaySession } from '../../src/session/play-session';
import { ReckonedAhead } from '../../src/presentation/reckoned-ahead';

// The danger of the fights an act here could lead to, reckoned while the player reads (OR-145 (b), the owner's 1.5 s
// two acts in: "Ask Eamon about the king-barrow" gave an aim whose giver warned of its band, and the warning played
// the band's fights before the answer): a step a turn of the host's loop (ReckonedAhead.slice), so that
// an input that comes meanwhile is answered next (stop), and the act that needs a verdict reads it kept. Deterministic:
// the same fights, keyed and in their order (DangerSense.advance), whenever they are played; what is told is the same
// whether they were reckoned ahead or at the act. And the whole reckoning of a band a step or two on, which the
// screen of its room tells: the same fights, kept by their seeds (DangerSense.step), so that its mark is the one it
// would be. In a fight that waits on the player (battle), what the page after it will ask of the company as it would
// come out, once it is nearly over.
export class DangerAhead {
  private turn = 0;
  // Settled when nothing is left to reckon, or when stopped (for a driver that waits as a player reads).
  done: Promise<void> = Promise.resolve();
  start(session: PlaySession | undefined, battle?: Battle): void {
    const turn = ++this.turn;
    if (!session) { return; }
    const at = { turn, session, fighting: !!battle };
    const { campaign } = session;
    const steps = battle ? ReckonedAhead.won(campaign, () => StandingAhead.won(campaign, battle))
      : ReckonedAhead.steps(campaign, (c, lasting) => StandingAhead.of(c, lasting));
    this.done = new Promise(resolve => { setTimeout(() => { this.step(at, steps, resolve); }, 0); });
  }
  stop(): void { this.turn++; }
  // Until something is asked, or an act is begun, or the one whose fight it is goes on.
  private step(at: { turn: number; session: PlaySession; fighting: boolean }, steps: Generator<void>,
    resolve: () => void): void {
    if (at.turn !== this.turn || at.session.acting !== at.fighting
      || at.session.spend('background', () => steps.next().done)) { resolve(); return; }
    setTimeout(() => { this.step(at, steps, resolve); }, 0);
  }
}

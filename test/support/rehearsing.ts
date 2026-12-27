import type { Frame, Message, Request } from '../../src/creation/protocol';
import type { PlaySession } from '../../src/session/play-session';
import { EngineGuard } from '../../web/engine/engine-guard';

// A game played through the page's own host, as its worker has it: a rehearsal asked for by its row, and its fight
// answered as the page answers any fight, by what the frame waiting on the player offers.
export class Rehearsing {
  readonly posts: Message[] = [];
  readonly host = new EngineGuard(m => { this.posts.push(m); });
  readonly first: Frame;
  // The fight under way, until its end: the act asked, unanswered while it is fought.
  private asked?: Promise<Frame>;
  private done?: Frame;
  private failed?: unknown;
  constructor(readonly session: PlaySession) { this.first = this.host.adopt(session); }
  static moment(): Promise<void> { return new Promise(resolve => { setTimeout(resolve, 0); }); }
  get frames(): Frame[] { return this.posts.flatMap(m => m.kind === 'frame' ? [m.frame] : []); }
  // The game as it would be saved now: its transcript and its state.
  get checkpoint(): string { return JSON.stringify(this.session.checkpoint(true)); }
  page(move: string): Promise<Frame> { return this.host.handle({ kind: 'rehearsal', move }) as Promise<Frame>; }
  perform(command: string): Promise<Frame> { return this.opened({ kind: 'perform', command }); }
  // A foe chosen: the fight's first frame, waiting on its threshold.
  rehearse(foe: string): Promise<Frame> { return this.opened({ kind: 'rehearsal', move: `foe:${foe}` }); }
  private async opened(request: Request): Promise<Frame> {
    const from = this.frames.length;
    this.done = this.failed = undefined;
    this.asked = this.host.handle(request) as Promise<Frame>;
    this.asked.then(f => { this.done = f; }, (error: unknown) => { this.failed = error; });
    return this.next(from);
  }
  // Its fight answered once, by an act, by the company's own tactics (none), or pressed on: the frame that comes of it,
  // the next turn's or the end's.
  answer(as: { choice?: string; through?: boolean }): Promise<Frame> {
    const from = this.frames.length;
    void this.host.handle({ kind: 'fight', ...as });
    return this.next(from);
  }
  // Fought through to its end, pressed on again wherever the engine stops for the player.
  async through(): Promise<Frame> {
    for (let i = 0; i < 400; i++) {
      const frame = await this.answer({ through: true });
      if (frame.combat?.outcome) { return frame; }
    }
    throw new Error('The fight came to no end');
  }
  // What its act came to: refused, where the game was left for another.
  get end(): Promise<Frame> { return this.asked!; }
  private async next(from: number): Promise<Frame> {
    for (let i = 0; i < 20000; i++) {
      if (this.failed) { throw this.failed; }
      if (this.done) { return this.done; }
      const frame = this.frames.slice(from).findLast(f => f.combat && !f.combat.outcome);
      if (frame) { return frame; }
      await Rehearsing.moment();
    }
    throw new Error('Nothing came of it');
  }
}

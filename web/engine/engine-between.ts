import type { Frame, Message } from '../../src/creation/protocol';
import type { PlaySession } from '../../src/session/play-session';
import { PlayCensus } from '../../src/presentation/play-census';
import type { Screen } from '../../src/presentation/screen-types';

// What the host has when something is laid between frames: the game in play, the screen the page last had of it, the
// frame it was last told, and the command under way, if any (one in a fight waits on the player, and is waited for by
// nothing).
export interface Hosted {
  session?: PlaySession; screen?: Screen; frame?: Frame; acting: Promise<unknown> | false;
}
export type Standing = Required<Pick<Hosted, 'session' | 'screen'>> & Pick<Hosted, 'frame'>;
// What the page draws of the company's country beside its frame, laid once the frame has gone: no frame holds it and
// none waits on it. A step at a time, a press heard between two of them and answered first, and sent by itself (the hex
// the aside draws: EngineHex, OR-11323; the map's chart: EngineChart, OR-11326).
export abstract class EngineBetween {
  // How long the worker is at it before a press is heard.
  static readonly piece = 8;
  private asked = 0; private timer?: ReturnType<typeof setTimeout>;
  // heard: a turn of the worker's loop, over at once where a press comes (EngineTakeUp.heard).
  constructor(protected readonly host: () => Hosted, protected readonly post: (message: Message) => void,
    private readonly heard: () => Promise<void>) {}
  // What it is, as the census of what went wrong names it.
  protected abstract readonly called: string;
  // Whether it is laid after a frame at all.
  protected abstract wanted(): boolean;
  // What it reads, worked out a step at a time; and then it, sent.
  protected abstract steps(at: Standing): Iterator<void>;
  protected abstract laid(at: Standing): void;
  // Where it could not be laid.
  protected failed(_at: Standing): void { /* the page has what its frame has */ }
  // A frame told: it is laid after it.
  follow(): void {
    this.stop();
    const asked = this.asked;
    if (this.wanted()) { this.timer = setTimeout(() => { void this.lay(asked); }, 0); }
  }
  stop(): void { this.asked++; clearTimeout(this.timer); }
  // The host with no command under way: one that is, is waited for, and tells a frame of its own.
  protected async clear(): Promise<Hosted> {
    for (let act = this.host().acting; act; act = this.host().acting) { await act; await this.heard(); }
    return this.host();
  }
  private async lay(asked: number): Promise<void> {
    const { session, screen, frame } = await this.clear();
    if (asked !== this.asked || !session || !screen) { return; }
    const at = { session, screen, ...frame ? { frame } : {} };
    try {
      const steps = this.steps(at);
      for (let since = performance.now(); !session.spend('background', () => steps.next()).done;) {
        if (performance.now() - since < EngineBetween.piece) { continue; }
        await this.heard();
        if (asked !== this.asked) { return; }
        if (this.host().acting) { await this.lay(asked); return; }
        since = performance.now();
      }
      session.spend('background', () => { this.laid(at); });
    } catch (error) {
      PlayCensus.counted(error, this.called);
      this.failed(at);
    }
  }
}

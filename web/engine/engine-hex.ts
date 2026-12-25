import type { Message } from '../../src/creation/protocol';
import type { PlaySession } from '../../src/session/play-session';
import { HexView } from '../../src/presentation/hex-view';
import { PlayCensus } from '../../src/presentation/play-census';
import { ScreenViews } from '../../src/presentation/screen-views';
import type { Screen } from '../../src/presentation/screen-types';

// What the host has when the hex is laid: the game in play, the screen the page last had of it, and the command under
// way, if any (one in a fight waits on the player, and is waited for by nothing).
interface Hosted { session?: PlaySession; screen?: Screen; acting: Promise<unknown> | false }
// The hex the company is in, laid for the page's aside (HexView, OR-11253), and only while that is open: asked for as
// it opens (Request hex), and after each frame told while it stays so. No frame holds it and none waits on it: a life's
// first page had spent 200 ms on it, before anything on the page drew it (OR-11323). It is laid once the frame has
// gone, a step at a time, a press heard between two of them and answered first, and sent by itself (Message hex) where
// it is not the one the page has.
export class EngineHex {
  // How long the worker is at it before a press is heard.
  static readonly piece = 8;
  private open = false; private asked = 0; private timer?: ReturnType<typeof setTimeout>;
  private sent?: { at: string; hex: Screen['hex'] };
  // heard: a turn of the worker's loop, over at once where a press comes (EngineTakeUp.heard).
  constructor(private readonly host: () => Hosted, private readonly post: (message: Message) => void,
    private readonly heard: () => Promise<void>) {}
  // The aside opened or put away: opened, it has no hex yet, whichever was sent before.
  opened(open: boolean): null {
    this.open = open; this.sent = undefined; this.follow();
    return null;
  }
  // A frame told: the hex laid after it, where the aside is open.
  follow(): void {
    this.stop();
    const asked = this.asked;
    if (this.open) { this.timer = setTimeout(() => { void this.lay(asked); }, 0); }
  }
  stop(): void { this.asked++; clearTimeout(this.timer); }
  private async lay(asked: number): Promise<void> {
    // A command under way is waited for: its own frame asks for the hex again.
    for (let act = this.host().acting; act; act = this.host().acting) { await act; await this.heard(); }
    const { session, screen } = this.host();
    if (asked !== this.asked || !session || !screen) { return; }
    let hex: Screen['hex'];
    try {
      const steps = HexView.ready(session.campaign, screen.place.id);
      for (let since = performance.now(); !session.spend('background', () => steps.next()).done;) {
        if (performance.now() - since < EngineHex.piece) { continue; }
        await this.heard();
        if (asked !== this.asked) { return; }
        if (this.host().acting) { await this.lay(asked); return; }
        since = performance.now();
      }
      hex = session.spend('background', () => ScreenViews.drawn(session.campaign, screen, ['hex'])).hex;
    } catch (error) {
      // The aside then stands without it, as where the company is on no drawn land.
      PlayCensus.counted(error, 'hex');
    }
    if (this.sent?.at === screen.place.id && this.sent.hex === hex) { return; }
    this.sent = { at: screen.place.id, hex };
    this.post({ kind: 'hex', at: screen.place.id, ...hex ? { hex } : {} });
  }
}

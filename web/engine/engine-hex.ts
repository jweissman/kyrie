import { HexView } from '../../src/presentation/hex-view';
import { ScreenViews } from '../../src/presentation/screen-views';
import type { Screen } from '../../src/presentation/screen-types';
import { EngineBetween, type Standing } from './engine-between';

// The hex the company is in, laid for the page's aside (HexView, OR-11253), and only while that is open: asked for as
// it opens (Request hex), and after each frame told while it stays so (EngineBetween): a life's first page had spent
// 200 ms on it, before anything on the page drew it (OR-11323). Sent by itself (Message hex) where it is not the one
// the page has.
export class EngineHex extends EngineBetween {
  protected readonly called = 'hex';
  private open = false;
  private sent?: { at: string; hex: Screen['hex'] };
  // The aside opened or put away: opened, it has no hex yet, whichever was sent before.
  opened(open: boolean): null {
    this.open = open; this.sent = undefined; this.follow();
    return null;
  }
  protected wanted(): boolean { return this.open; }
  protected steps({ session, screen }: Standing): Iterator<void> {
    return HexView.ready(session.campaign, screen.place.id);
  }
  protected laid({ session, screen }: Standing): void {
    this.send(screen.place.id, ScreenViews.drawn(session.campaign, screen, ['hex']).hex);
  }
  // The aside then stands without it, as where the company is on no drawn land.
  protected override failed({ screen }: Standing): void { this.send(screen.place.id, undefined); }
  private send(at: string, hex: Screen['hex']): void {
    if (this.sent?.at === at && this.sent.hex === hex) { return; }
    this.sent = { at, hex };
    this.post({ kind: 'hex', at, ...hex ? { hex } : {} });
  }
}

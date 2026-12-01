import type { Message } from '../../src/creation/protocol';
import { PlayCensus } from '../../src/presentation/play-census';

// A game the engine could not keep (OR-5262): the act it followed is already answered and performed, and nothing of
// play waits on the keep. Its failure is said to the page once, in the game's words and never the error's, however
// often it fails again before a keep holds; and the keep is tried again of itself, a few times, as well as after the
// next act. A keep that holds lets the page know (its 'saved'), and the next failure is said again. Every client keeps
// on past it: the terminal's is TerminalSlots.keep.
export class KeepFailure {
  // How long after a failure the keep is tried again of itself, each time it fails again (ms).
  static readonly after = [1000, 4000, 15000];
  private failing = false; private tries = 0; private timer?: ReturnType<typeof setTimeout>;
  constructor(private readonly post: (message: Message) => void, private readonly again: () => void) {}
  failed(error: unknown) {
    PlayCensus.counted(error, 'keep');
    if (!this.failing) {
      this.failing = true;
      this.post({ kind: 'unkept', reason: PlayCensus.said(error), said: PlayCensus.unkept });
    }
    const wait = KeepFailure.after[this.tries++];
    if (wait === undefined || this.timer) { return; }
    this.timer = setTimeout(() => { this.timer = undefined; this.again(); }, wait);
    (this.timer as { unref?: () => void }).unref?.();
  }
  kept() {
    this.failing = false; this.tries = 0;
    if (this.timer) { clearTimeout(this.timer); this.timer = undefined; }
  }
}

import type { Frame, Message, Request } from '../../src/creation/protocol';
import { BookHost } from '../../web/engine/book-host';

// A trial of the books' asked of the engine as its page asks it (TrialReader), and all it was told.
export class TrialWatched {
  readonly heard: Message[] = [];
  private readonly host: BookHost;
  private constructor(asked: Extract<Request, { kind: 'trial' }>) {
    this.host = BookHost.of(asked, m => { this.heard.push(m); });
  }
  static async of(entry: string, level: number): Promise<TrialWatched> {
    const asked = { kind: 'trial' as const, entry, level }, w = new TrialWatched(asked);
    await w.host.handle(asked);
    return w;
  }
  ask(request: Request): Promise<Frame> { return this.host.handle(request) as Promise<Frame>; }
  move(move: string): Promise<Frame> { return this.ask({ kind: 'rehearsal', move }); }
  get frames(): Frame[] { return this.heard.flatMap(m => m.kind === 'frame' ? [m.frame] : []); }
  // Held where it stands, so that nothing more is told once the spec is done with it.
  close(): Promise<Frame> { return this.move('hold'); }
}

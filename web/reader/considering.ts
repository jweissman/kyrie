import type { Request } from '../../src/creation/protocol';
import type { AttentionState } from '../../src/presentation/attention';
import { SessionAttention } from '../../src/session/session-attention';

// The row a hand with a mouse or keys considers now (the pointer over it, or the keys' focus on it), and what its
// second look says, on the screen it is considered on: shown in the reserved line under the rows (OR-2557), never by
// growing the row or the menu. Kept apart from the page (no DOM, no React), as SecondLooks is.
// What is attended is the session's (OR-8430, OR-7613): the page tells the engine each row the hand comes to and the
// rows offered (the one machine of attention, src/presentation/attention, held by the session for every client, the
// terminal's cursor as the page's row), and draws what it answers; the page keeps only each row's words, by the screen
// they are said on. The pointer leaving the rows, or the rows going still under it while the engine answers a press,
// is no change of attention: the line had emptied at every press, and at every move between the rows and the
// narration. A screen drawn anew says nothing until the hand moves again; a row taken lets the attention go (the host).
// With no engine to tell (a page drawn alone: the lookbook, a spec), a session's attention of its own stands in.
export class Considering {
  private on?: unknown;
  private readonly alone = new SessionAttention();
  private s: AttentionState = this.alone.state;
  private readonly said = new Map<string, string>();
  private readonly heard = new Set<() => void>();
  private told = 0;
  // How the engine is told (EngineClient.request), where there is one.
  tell?: (request: Request) => Promise<unknown>;
  now(on: unknown): string | undefined {
    return this.on === on && this.s.attended !== undefined ? this.said.get(this.s.attended) || undefined : undefined;
  }
  // The row by its id, its look's words ('' where it has none), among the rows offered on the screen; no words at all:
  // the pointer gone from the rows, which leaves the line as it was.
  set(text: string | undefined, on: unknown, id = text ?? '', offered: readonly string[] = [id]) {
    if (on !== this.on) { this.on = on; this.said.clear(); }
    if (text === undefined) { this.step({ kind: 'leave' }); return; }
    this.said.set(id, text);
    this.step({ kind: 'offered', available: offered });
    this.step({ kind: 'attend', id });
  }
  get phase(): AttentionState['phase'] { return this.s.phase; }
  private step(event: Extract<Request, { kind: 'attention' }>['event']) {
    if (!this.tell) {
      if (event.kind === 'offered') { this.alone.offered(event.available); } else { this.alone.send(event); }
      this.received(this.alone.state);
      return;
    }
    // Answered in the order told: only the last told is drawn.
    const n = ++this.told;
    void this.tell({ kind: 'attention', event }).then(this.answered.bind(this, n));
  }
  private answered(n: number, state: unknown) {
    if (n === this.told && state) { this.received(state as AttentionState); }
  }
  private received(next: AttentionState) {
    const was = this.now(this.on);
    this.s = next;
    if (this.now(this.on) !== was) { for (const heard of this.heard) { heard(); } }
  }
  subscribe = (heard: () => void): (() => void) => {
    this.heard.add(heard);
    return this.unheard.bind(this, heard);
  };
  private unheard(heard: () => void) { this.heard.delete(heard); }
}

import { Attention, type AttentionEvent, type AttentionState } from '../../src/presentation/attention';

// The row a hand with a mouse or keys considers now (the pointer over it, or the keys' focus on it), and what its
// second look says, on the screen it is considered on: shown in the reserved line under the rows (OR-2557), never by
// growing the row or the menu. Kept apart from the page (no DOM, no React), as SecondLooks is.
// Its attention is the one machine's (src/presentation/attention: the owner, 2 December, OR-7182): the last meaningful
// object of attention is kept until the hand or the keys go to another row. The pointer leaving the rows, or the rows
// going still under it while the engine answers a press (the stage takes no pointer then, and the browser says the
// pointer left), is no change of attention: the line had emptied at every press, and at every move between the rows
// and the narration. The next screen begins it again.
export class Considering {
  private on?: unknown;
  private s: AttentionState = Attention.start([]);
  private readonly said = new Map<string, string>();
  private readonly heard = new Set<() => void>();
  now(on: unknown): string | undefined {
    return this.on === on && this.s.attended !== undefined ? this.said.get(this.s.attended) || undefined : undefined;
  }
  // The row by its id, its look's words ('' where it has none), among the rows offered on the screen; no words at all:
  // the pointer gone from the rows, which leaves the line as it was.
  set(text: string | undefined, on: unknown, id = text ?? '', offered: readonly string[] = [id]) {
    this.screen(on, offered);
    if (text === undefined) { this.step({ kind: 'leave' }); return; }
    this.said.set(id, text);
    this.step({ kind: 'recompose', available: offered });
    this.step({ kind: 'attend', id });
  }
  get phase(): AttentionState['phase'] { return this.s.phase; }
  private screen(on: unknown, offered: readonly string[]) {
    if (on === this.on) { return; }
    this.on = on; this.s = Attention.start(offered); this.said.clear();
  }
  private step(e: AttentionEvent) {
    const next = Attention.step(this.s, e, { instrument: false });
    if (next === this.s) { return; }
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

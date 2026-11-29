// The row a hand with a mouse or keys considers now (the pointer over it, or the keys' focus on it), and what its
// second look says, on the screen it is considered on: shown in the reserved line under the rows (OR-2557), never by
// growing the row or the menu. Kept apart from the page (no DOM, no React), as SecondLooks is.
export class Considering {
  private at?: { text: string; on: unknown };
  private readonly heard = new Set<() => void>();
  now(on: unknown): string | undefined { return this.at && this.at.on === on ? this.at.text : undefined; }
  set(text: string | undefined, on: unknown) {
    const next = text ? { text, on } : undefined;
    if (next?.text === this.at?.text && next?.on === this.at?.on) { return; }
    this.at = next;
    for (const heard of this.heard) { heard(); }
  }
  subscribe = (heard: () => void): (() => void) => {
    this.heard.add(heard);
    return this.unheard.bind(this, heard);
  };
  private unheard(heard: () => void) { this.heard.delete(heard); }
}

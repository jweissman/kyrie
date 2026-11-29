import type { HoldEnds } from './press-hold';

// Which row's second look stands open (OR-2270; the owner, 28 November: a tap reads, a long press commits): one at a
// time, on the screen it was opened on, so that a new frame closes it. A tap on a row's way to it (the mark beside a
// row a press takes: RowDepth's 'beside') opens it, and a second tap closes it; a tap anywhere else closes it, and does
// what it does there. A row the engine holds ('press': Press, OR-1975) is read at a press, its second look opened or
// closed, and taken only at a hold. Nothing here takes an act: taking is its row's, as it always was.
// Kept apart from the page (no DOM, no React), so that a spec holds it to its contract with a held press's own clock.
export class SecondLooks {
  private at?: { id: string; on: unknown; lines?: readonly string[] };
  private readonly heard = new Set<() => void>();
  // The row whose look is open on this screen (on: the frame it was opened on), or none.
  open(on: unknown): string | undefined { return this.at && this.at.on === on ? this.at.id : undefined; }
  // What the open look says (its title, then each colour's why), where it was opened with its words.
  said(on: unknown): readonly string[] | undefined { return this.open(on) !== undefined ? this.at?.lines : undefined; }
  // A tap on a row's way to its look: opened, or closed where it was open; lines: what it says, for the reserved line
  // under the rows that shows it (OR-2557).
  toggle(id: string, on: unknown, lines?: readonly string[]) {
    this.set(this.open(on) === id ? undefined : { id, on, ...lines ? { lines } : {} });
  }
  // A tap anywhere else, or the row taken: closed.
  elsewhere() { this.set(undefined); }
  // A held row's press as it reads and takes (PressHold's ends): a press reads, its look opened or closed; a hold takes
  // it, its look closed first.
  held(id: string, on: unknown, take: () => void): Pick<HoldEnds, 'read' | 'take'> {
    return { read: this.toggle.bind(this, id, on), take: this.taken.bind(this, take) };
  }
  subscribe = (heard: () => void): (() => void) => {
    this.heard.add(heard);
    return this.unheard.bind(this, heard);
  };
  private taken(take: () => void) { this.elsewhere(); take(); }
  private unheard(heard: () => void) { this.heard.delete(heard); }
  private set(at: { id: string; on: unknown } | undefined) {
    if (at?.id === this.at?.id && at?.on === this.at?.on) { return; }
    this.at = at;
    for (const heard of this.heard) { heard(); }
  }
}


import type { Point } from 'kyr-cartographer';

// A word of the player's own about something that stands in an arena, or a room of it: what it is called on the page
// (title) and by the drawing (of), and where whoever wrote it stood.
export interface Note { title: string; of: string; arena: string; at: Point; word: string }

// The notes that are made on the way, kept on the player's own machine and sent nowhere (DR-689), and read out as one
// list, by which each thing can be found again and mended.
export class ArenaNotes {
  private static readonly key = 'kyrie-arena-notes';
  private readonly all: Note[];
  constructor(private readonly store?: Pick<Storage, 'getItem' | 'setItem'>) { this.all = this.read(); }
  // A page that may keep nothing keeps them for as long as it is open.
  static here(this: void): ArenaNotes {
    try { return new ArenaNotes(localStorage); } catch { return new ArenaNotes(); }
  }
  private read(): Note[] {
    try {
      const kept = JSON.parse(this.store?.getItem(ArenaNotes.key) ?? '[]') as unknown;
      return Array.isArray(kept) ? kept as Note[] : [];
    } catch { return []; }
  }
  get many(): number { return this.all.length; }
  keep(note: Note): void {
    this.all.push(note);
    try { this.store?.setItem(ArenaNotes.key, JSON.stringify(this.all)); } catch { /* There is no more room there. */ }
  }
  // One to a line.
  get text(): string {
    return this.all.map(({ title, of, arena, at: [x, y], word }) =>
      `- ${title} (${arena}, ${of}, from ${x.toFixed(1)} ${y.toFixed(1)}): ${word}`).join('\n');
  }
  // To the clipboard; whether it is there.
  async copied(): Promise<boolean> {
    try { await navigator.clipboard.writeText(this.text); return true; } catch { return this.byHand(); }
  }
  // Where a page may not have the clipboard for the asking, as on a plain address.
  private byHand(): boolean {
    const all = Object.assign(document.createElement('textarea'), { value: this.text });
    document.body.append(all);
    all.select();
    const { execCommand } = document as { execCommand?(what: string): boolean }, done = execCommand?.call(document, 'copy');
    all.remove();
    return !!done;
  }
}

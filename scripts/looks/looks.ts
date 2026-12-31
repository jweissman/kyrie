// What there is to look at on a page (DR-631, OR-13797), counted from what it draws, whatever its dress: each line of
// words and each mark that can be pressed, where it stands and in what size of letter (PageRead), beside the facts the
// engine holds of the same moment (Facts). The painting is not counted: it is what the rest is laid over.
//   boxes: the places to look. What stands together is one: lines on the same ground (a card, a pane, or the page's)
//     a line and a half apart or less, or side by side within two and a half; all that is drawn on one card or pane;
//     and the rows of one list, whatever each is drawn on.
//   columns: the most of them met on one line across the page.
//   sizes: the sizes of letter.
//   twice: a fact said again outside the rows and the telling, or two such lines alike.
//   idle: a fact said there which no row now shown turns on.
// A telling is a sentence or more: its words are the story's, and a name in it is no second saying.
export type Rect = readonly [x: number, y: number, w: number, h: number];
// One line of words, or one mark: at: the block of words it is of; ground: the ground it is drawn on, where it is one
// of its own, no larger than three fifths of the window; row: of a row that can be chosen.
export interface Line { rect: Rect; at: number; text: string; size: number; row?: true; ground?: number }
// A fact as a page would say it (says), and what a row would say that turned on it (bears; none: it always bears).
export interface Fact { id: string; says: string; bears?: string }
// How long a press waited for its words: came, to the first of them in the page; read, to when all of them could be
// read, none faint nor still to come.
export interface Wait { came: number; read: number }
// A page as it was read: which, in what dress and at what size, what stands on it, and how long the press that came to
// it waited (for the place, the press that left the talk for it; for the fight, one of its first order).
export interface Looked { page: string; dress: string; size: string; lines: Line[]; facts: Fact[]; wait?: Wait }
type Counted = Look & { wait: number };
export interface Look { boxes: number; columns: number; sizes: number; twice: number; idle: number }

export class Looks {
  // How far apart, in the taller one's own height, two lines still stand together; and two rows of one list.
  static readonly across = 2.5;
  static readonly down = 1.5;
  static readonly rows = 3;
  static of(lines: readonly Line[], facts: readonly Fact[]): Look {
    const boxes = this.boxes(lines);
    return { boxes: boxes.length, columns: this.columns(boxes), sizes: this.sizes(lines).length,
      twice: this.twice(lines, facts).length, idle: this.idle(lines, facts).length };
  }
  // The boxes, each the rect about what stands together.
  static boxes(lines: readonly Line[]): Rect[] {
    const of = lines.map((_, i) => i);
    lines.forEach((a, i) => {
      lines.slice(0, i).forEach((b, j) => { if (this.together(a, b)) { of[this.root(of, i)] = this.root(of, j); } });
    });
    const held = new Map<number, Rect>();
    lines.forEach((l, i) => {
      const was = held.get(this.root(of, i));
      held.set(this.root(of, i), was ? this.about(was, l.rect) : l.rect);
    });
    return [...held.values()].sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  }
  private static root(of: readonly number[], i: number): number { return of[i] === i ? i : this.root(of, of[i]!); }
  private static together(a: Line, b: Line): boolean {
    if (a.at === b.at || (a.ground !== undefined && a.ground === b.ground)) { return true; }
    const listed = !!a.row && !!b.row;
    if (!listed && a.ground !== b.ground) { return false; }
    const [ax, ay, aw, ah] = a.rect, [bx, by, bw, bh] = b.rect;
    const across = Math.max(ax, bx) - Math.min(ax + aw, bx + bw), down = Math.max(ay, by) - Math.min(ay + ah, by + bh);
    const high = Math.max(ah, bh);
    return across < 0 ? down <= (listed ? this.rows : this.down) * high : down < 0 && across <= this.across * high;
  }
  private static about(a: Rect, b: Rect): Rect {
    const x = Math.min(a[0], b[0]), y = Math.min(a[1], b[1]);
    return [x, y, Math.max(a[0] + a[2], b[0] + b[2]) - x, Math.max(a[1] + a[3], b[1] + b[3]) - y];
  }
  static columns(boxes: readonly Rect[]): number {
    return Math.max(0, ...boxes.map(([, y]) => boxes.filter(b => b[1] <= y && y < b[1] + b[3]).length));
  }
  static sizes(lines: readonly Line[]): number[] {
    return [...new Set(lines.filter(l => l.size && l.text).map(l => Math.round(l.size)))].sort((a, b) => a - b);
  }
  // The blocks of words that are no row's and no telling's: names, heads, figures, marks.
  static labels(lines: readonly Line[]): string[] {
    const blocks = new Map<number, string>();
    for (const l of lines) { if (!l.row && l.text) { blocks.set(l.at, l.text); } }
    return [...blocks.values()].filter(t => !this.telling(t));
  }
  static telling(text: string): boolean { return /[.!?…]["'”’)]*$/.test(text) && text.split(/\s+/).length > 5; }
  static twice(lines: readonly Line[], facts: readonly Fact[]): string[] {
    const labels = this.labels(lines);
    const again = facts.flatMap(f => labels.filter(t => this.said(f.says, t)).slice(1).map(() => f.id));
    const alike = labels.filter((t, i) => /\p{L}/u.test(t) && !facts.some(f => this.said(f.says, t))
      && labels.slice(0, i).some(u => u.toLowerCase() === t.toLowerCase()));
    return [...again, ...alike];
  }
  static idle(lines: readonly Line[], facts: readonly Fact[]): string[] {
    const labels = this.labels(lines), rows = lines.filter(l => l.row).map(l => l.text);
    return facts.filter(f => f.bears !== undefined && labels.some(t => this.said(f.says, t))
      && !rows.some(t => this.said(f.bears!, t))).map(f => f.id);
  }
  private static said(pattern: string, text: string): boolean { return new RegExp(pattern, 'iu').test(text); }
  static readonly held = ['boxes', 'columns', 'sizes', 'twice', 'idle', 'wait'] as const;
  static counted(l: Looked): Counted {
    return { ...this.of(l.lines, l.facts), wait: l.wait ? Math.ceil((l.wait.read - l.wait.came) / 100) * 100 : 0 };
  }
  // By what each is held under, the worse of its sizes.
  static counts(all: readonly Looked[]): Record<string, number> {
    const out: Record<string, number> = {};
    for (const l of all) {
      const counted = this.counted(l);
      for (const what of this.held) {
        const key = `${l.dress}.${l.page}.${what}`;
        out[key] = Math.max(out[key] ?? 0, counted[what]);
      }
    }
    return out;
  }
  // What stands over its ratchet: a count by any at all, a wait by more than a tenth of a second, which is a frame or
  // two of a machine under load.
  static over(counts: Record<string, number>, kept: Record<string, number>): string[] {
    return Object.entries(counts).filter(([key, n]) => n > (kept[key] ?? 0) + (key.endsWith('.wait') ? 100 : 0))
      .map(([key, n]) => `looks.${key}: ${n}, held at ${kept[key] ?? 0}`);
  }
}

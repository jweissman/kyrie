import type { Cost } from './arena-painter';

// What each part of an arena's picture costs, in a small table under the frames' own line (ArenaFrames), in
// milliseconds: of the page's thread, now; and of the thread and the card at two sizes of picture as they were measured
// and kept (scripts/arena-costs.ts). What a card says of one frame has its waiting in it, and is not shown.
export class ArenaCosts {
  readonly told = document.createElement('table');
  constructor() { this.told.className = 'arena-costs'; }
  shown(all: readonly Cost[]): void {
    this.told.hidden = !all.length;
    this.told.replaceChildren(...ArenaCosts.rows(all).map((row, i) => ArenaCosts.row(row, i ? 'td' : 'th')));
    // For the script, which has each part drawn many times over and can make sense of it.
    for (const [i, { card }] of all.entries()) { this.told.rows[i + 1]!.dataset.card = String(card ?? ''); }
  }
  private static row(cells: readonly string[], kind: 'td' | 'th'): HTMLElement {
    const row = document.createElement('tr');
    row.append(...cells.map(textContent => Object.assign(document.createElement(kind), { textContent })));
    return row;
  }
  // The head; a row to each part, left empty where there is none of it here; and all of them together.
  static rows(all: readonly Cost[]): string[][] {
    const { said, whole } = ArenaCosts, kept = [0, 1, 2].map(i => whole(all.map(c => c.kept?.[i])));
    return [['ms a frame', 'thread', 'kept', 'card kept', 'large'],
      ...all.map(c => [c.is, c.gone ? 'gone' : said(c.thread), ...[0, 1, 2].map(i => said(c.kept?.[i]))]),
      ['all', whole(all.map(c => c.thread)), ...kept]];
  }
  private static whole(this: void, all: readonly (number | undefined)[]): string {
    const had = all.filter(n => n !== undefined);
    return ArenaCosts.said(had.length ? had.reduce((a, b) => a + b, 0) : undefined);
  }
  private static said(this: void, n?: number): string { return n === undefined ? '' : n.toFixed(2); }
}

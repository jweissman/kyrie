import { RowDepth, type Depth } from '../../src/frame/row-depth';
import { RowDepths } from '../../src/frame/row-depths';
import type { Question } from '../../src/frame/talk-question';
import type { Choice } from '../../src/presentation/choice-list';
import { TerminalDepths } from '../../src/cli/terminal-depths';
import type { Listed, Offered } from '../../src/cli/terminal';
import { ZxGrids } from '../../web/reader/spectrum/zx-grid';
import { ZxRows } from '../../web/reader/spectrum/zx-rows';
import { ZxPages } from '../../web/reader/spectrum/zx-pages';
import { Typography } from '../../src/presentation/typography';

// A row's title on one line on every client (the owner's playtest, 13 December, OR-8558: a title spilled onto two lines
// is unreadable on a client narrower than the page): the words each client draws of every row a question asks, against
// the characters its line holds, measured from its own style and grid:
// - the page at 390 (RowDepth.width): the menu's column the safe zone's width, 312 px, the row's words 274 px of it
//   less a finger's second-look mark (about 250 px), at Source Sans 3's 15.5 px, about 7.2 px a character on the page
//   built (28 November: lines broke after 28 to 41 characters): 34;
// - the page at 1280 (RowDepth.desk): 55 (its derivation there);
// - the terminal: its 80 columns, less the number a row is printed after ("  1. ") and a column the line is broken
//   short of (Terminal: width - 1);
// - the Spectrum: its box of words in character cells (ZxGrids.place: two characters a painting cell), less its padding
//   each side (1ch) and the row's bar and the gap after it (1ch each): at 1280 by 800 on a desk, and at 390 by 844 on a
//   phone of three device pixels to the CSS pixel. The phone's menu reaches into the bleed (ZxGrids.outset).
export interface RowLine { client: string; words: string; most: number }
export class RowLines {
  static readonly terminal = 80 - 1 - '  1. '.length;
  static spectrum(width: number, height: number, dpr: number): number {
    const grid = ZxGrids.of(width, height, dpr);
    return ZxGrids.rowWidth(grid);
  }
  static readonly measures = { page390: RowDepth.width, page1280: RowDepth.desk, terminal: RowLines.terminal,
    spectrum1280: RowLines.spectrum(1280, 800, 1), spectrum390: RowLines.spectrum(390, 844, 3) };
  // Every row a question asks, with its depths where it has them: the place's page, a talk's, every page of every
  // lens, the fight's hand.
  static rows(q: Question | undefined): { row: Choice; depth?: Depth; spectrum: boolean }[] {
    if (!q) { return []; }
    const asked = (rows: readonly Choice[], depths: Record<string, Depth> | undefined, spectrum: boolean) =>
      rows.map(row => ({ row, ...depths?.[row.id] ? { depth: depths[row.id]! } : {}, spectrum }));
    return [...asked(q.place?.rows ?? [], q.place?.depths, true), ...asked(q.talk?.rows ?? [], q.talk?.depths, true),
      ...Object.values(q.lenses ?? {}).flatMap(l => Object.values(l.levels)
        .flatMap(v => asked(v.rows.filter(r => !v.to[r.id]), l.depths, false))),
      ...Object.values(q.hand?.levels ?? {}).flatMap(pages => pages.flatMap(p => asked(p.rows, undefined, true)))];
  }
  // The words each client draws of each row, and the most its line holds.
  static lines(q: Question | undefined): RowLine[] {
    const m = RowLines.measures, out: RowLine[] = [], depths = RowDepths.of(q);
    for (const { row, depth, spectrum } of RowLines.rows(q)) {
      const page = (narrow: boolean) => Typography.plain(depth ? RowDepth.line(depth, narrow) : row.label);
      out.push({ client: 'page390', words: page(true), most: m.page390 },
        { client: 'page1280', words: page(false), most: m.page1280 });
      const listed: Listed = { id: row.id, name: row.label, time: 0 };
      const printed = TerminalDepths.deepened({ all: [listed], first: [listed] } as Offered, q).first[0]!;
      out.push({ client: 'terminal', words: Typography.plain(printed.intent ?? printed.name), most: m.terminal });
      if (spectrum) {
        const zx = ZxRows.words(row.id, ZxPages.plain(row.label), Object.fromEntries(depths)).label;
        out.push({ client: 'spectrum1280', words: zx, most: m.spectrum1280 },
          { client: 'spectrum390', words: zx, most: m.spectrum390 });
      }
    }
    return out;
  }
  // The words of each client wider than its line, each once.
  static over(lines: readonly RowLine[]): Record<string, string[]> {
    const out: Record<string, Set<string>> = {};
    for (const l of lines) {
      if (l.words.length > l.most) { (out[l.client] ??= new Set()).add(l.words); }
    }
    return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, [...v].sort()]));
  }
}

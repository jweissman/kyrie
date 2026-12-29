import type { Frame } from '../../src/creation/protocol';
import { MenuTree } from '../../src/frame/menu-tree';
import { GatheredRow } from '../../src/frame/gathered-row';
import { TimeRow } from '../../src/frame/time-row';
import type { Choice } from '../../src/presentation/choice-list';

// The place's own rows that ask for one of several in place of the four (OR-13284): how long to wait (TimeRow), and
// which of the ways to go by, of the company to talk to or of the rest to do (GatheredRow). For a census that reads the
// whole of a page, and a player who presses to it.
export class AskedRows {
  // More ways… is a row of two kinds by one id: one that asks, and one that turns to pages of its own (OnwardRows).
  static is({ id, command }: Pick<Choice, 'id' | 'command'>): boolean {
    return (id === TimeRow.id || GatheredRow.is(id)) && command === `focus:ask:${id}`;
  }
  // The rows it asks among, on every page of the asking, with the presses each is from the row (1, or more by More…).
  // The look at a thing is one of them.
  static behind(frame: Frame, row: Pick<Choice, 'id' | 'command'>): { row: Choice; presses: number }[] {
    const page = (n: number) => MenuTree.question(frame, { kind: 'place', asking: row.id, page: n }).place;
    if (!this.is(row)) { return []; }
    // The asking is a page further than the one it was asked from (PlaceQuestion.asking).
    return Array.from({ length: (page(0)?.page.of ?? 1) - 1 }, (_, n) => (page(n)?.rows ?? [])
      .filter(r => !!r.command && !/^focus:(place|page)/.test(r.command)).map(r => ({ row: r, presses: n + 1 })))
      .flat();
  }
  // A page's rows, each such row given as those it asks among.
  static whole(frame: Frame, rows: readonly Choice[]): Choice[] {
    return rows.flatMap(r => (this.is(r) ? this.behind(frame, r).map(b => b.row) : [r]));
  }
  // These rows and every one that can be come to from them by what they ask, a thing's look among them (ThingAsked).
  static all(frame: Frame, rows: readonly Choice[], been = new Set<string>()): Choice[] {
    return rows.flatMap(r => {
      const asking = /^focus:ask:(.+)$/.exec(r.command ?? '')?.[1];
      if (!asking || been.has(asking)) { return [r]; }
      been.add(asking);
      const at = (page: number) => MenuTree.question(frame, { kind: 'place', asking, page }).place;
      const pages = Array.from({ length: (at(0)?.page.of ?? 1) - 1 }, (_, n) => at(n)!.rows);
      return [r, ...this.all(frame, pages.flat(), been)];
    });
  }
}

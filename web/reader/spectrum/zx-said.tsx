import { useRef, useState } from 'react';
import { SaidRoom } from '../said-room';
import { ZxRows, type ZxRow } from './zx-rows';
import type { ZxParts } from './zx-screen';

type ZxPaged = Pick<ZxParts, 'rows' | 'diamond'>;
// away: said, and put away since: its room is kept all the same (ZxSaid.roomed).
interface ZxKept { words: string; page: string; away?: true }
// The line under the rows that says what the lit row is: what its press costs, risks or asks (ZxRow.say) never cut, its
// room kept for the tallest of the page's rows (SaidRoom, OR-11206), two lines at the least; what more is said of a row
// (ZxRow.more) follows it in the room that is left. What a key asked (asked) has all the room it needs, and keeps it as
// long as the page stands. In the fight's region, fixed by the grid, two lines and no more.
export class ZxSaid {
  static View({ said, asked, rows, fixed }: { said: string; asked?: string; rows: readonly ZxRow[]; fixed: boolean }) {
    const at = useRef<HTMLParagraphElement>(null), now = useRef<HTMLSpanElement>(null);
    SaidRoom.useLines(at);
    const whole = SaidRoom.useWhole(now, said, ZxSaid.least(said, rows));
    return <p className="zx-said" aria-live="polite" ref={at}>
      {!fixed && <SaidRoom.View said={[...new Set([...ZxSaid.room(rows), ...asked ? [asked] : []])]} className="zx-said-room" />}
      <span className="zx-said-now" ref={now}>{whole}</span>
    </p>;
  }
  // How many of the clauses said stay whatever the room: what the lit row costs or risks, and the first that is said
  // after it (its aim, before who may be met on the way); and all of what a key had said.
  static least(said: string, rows: readonly ZxRow[]): number {
    const row = rows.find(r => ZxRows.said(r) === said), costs = row?.say?.split(' · ').length ?? 0;
    return row ? costs + 1 : said.split(' · ').length;
  }
  // The words a key had said, and how they are said.
  static use(parts: ZxParts): [string | undefined, (words?: string) => void, string | undefined] {
    const [kept, keep] = useState<ZxKept>(), now = useRef(parts);
    now.current = parts;
    const [say] = useState(() => (words?: string) => { keep(was => ZxSaid.keeps(words, now.current, was)); });
    return [ZxSaid.still(kept, parts), say, ZxSaid.roomed(kept, parts)];
  }
  // They are of the page as it stands, its rows by their names and colours and what its diamond holds, and are said for
  // as long as it does: an aim taken up on one screen had left "Nothing stands out here." under a row gone gold
  // (careful-reader-v3-13, P50; OR-12763).
  static keeps(words: string | undefined, parts: ZxPaged, was?: ZxKept): ZxKept | undefined {
    return words ? { words, page: ZxSaid.page(parts) } : was && { ...was, away: true };
  }
  static still(kept: ZxKept | undefined, parts: ZxPaged): string | undefined {
    return kept?.away ? undefined : ZxSaid.roomed(kept, parts);
  }
  // The words whose room is kept while the page stands, said still or put away: the rows stand over them, and as the
  // hand came to a row its going had moved every row down two lines, another now under the hand (OR-12965).
  static roomed(kept: ZxKept | undefined, parts: ZxPaged): string | undefined {
    return kept?.page === ZxSaid.page(parts) ? kept.words : undefined;
  }
  private static page(parts: ZxPaged): string {
    return JSON.stringify([parts.rows.map(r => [r.id, r.label, r.tone, r.tones]), parts.diamond?.words]);
  }
  // Every sentence the page's rows must have room for: each one's own, what it said before it asked to be chosen again,
  // and a held one's once it is read (ZxRows.again).
  static room(rows: readonly ZxRow[]): string[] {
    return [...new Set(rows.flatMap(r => [r.say, r.kept, ZxRows.held(r) && !r.shut ? ZxRows.again(r) : undefined])
      .filter((s): s is string => !!s))];
  }
}

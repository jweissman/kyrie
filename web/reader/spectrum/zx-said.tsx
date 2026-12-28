import { useRef, useState } from 'react';
import { SaidRoom } from '../said-room';
import { ZxRows, type ZxRow } from './zx-rows';
import type { ZxParts } from './zx-screen';

type ZxPaged = Pick<ZxParts, 'rows' | 'diamond'>;
interface ZxKept { words: string; page: string }
// The line under the rows that says what the lit row is: what its press costs, risks or asks (ZxRow.say) never cut, its
// room kept for the tallest of the page's rows (SaidRoom, OR-11206), two lines at the least; what more is said of a row
// (ZxRow.more) follows it in the room that is left. What a key asked (asked) has all the room it needs. In the fight's region, fixed by the grid, two lines and no more.
export class ZxSaid {
  static View({ said, asked, rows, fixed }: { said: string; asked?: string; rows: readonly ZxRow[]; fixed: boolean }) {
    const at = useRef<HTMLParagraphElement>(null);
    SaidRoom.useLines(at);
    return <p className="zx-said" aria-live="polite" ref={at}>
      {!fixed && <SaidRoom.View said={[...new Set([...ZxSaid.room(rows), ...asked ? [asked] : []])]} className="zx-said-room" />}
      <span className="zx-said-now">{said}</span>
    </p>;
  }
  // The words a key had said, and how they are said.
  static use(parts: ZxParts): [string | undefined, (words?: string) => void] {
    const [kept, keep] = useState<ZxKept>(), now = useRef(parts);
    now.current = parts;
    const [say] = useState(() => (words?: string) => { keep(ZxSaid.keeps(words, now.current)); });
    return [ZxSaid.still(kept, parts), say];
  }
  // They are of the page as it stands, its rows by their names and colours and what its diamond holds, and are said for
  // as long as it does: an aim taken up on one screen had left "Nothing stands out here." under a row gone gold
  // (careful-reader-v3-13, P50; OR-12763).
  static keeps(words: string | undefined, parts: ZxPaged): ZxKept | undefined {
    return words ? { words, page: ZxSaid.page(parts) } : undefined;
  }
  static still(kept: ZxKept | undefined, parts: ZxPaged): string | undefined {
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

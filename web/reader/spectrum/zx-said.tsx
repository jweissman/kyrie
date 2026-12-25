import { useRef } from 'react';
import { SaidRoom } from '../said-room';
import { ZxRows, type ZxRow } from './zx-rows';

// The line under the rows that says what the lit row is: what its press costs, risks or asks (ZxRow.say) never cut, its
// room kept for the tallest of the page's rows (SaidRoom, OR-11206), two lines at the least; what more is said of a row
// (ZxRow.more) follows it in the room that is left. In the fight's region, fixed by the grid, two lines and no more.
export class ZxSaid {
  static View({ said, rows, fixed }: { said: string; rows: readonly ZxRow[]; fixed: boolean }) {
    const at = useRef<HTMLParagraphElement>(null);
    SaidRoom.useLines(at);
    return <p className="zx-said" aria-live="polite" ref={at}>
      {!fixed && <SaidRoom.View said={ZxSaid.room(rows)} className="zx-said-room" />}
      <span className="zx-said-now">{said}</span>
    </p>;
  }
  // Every sentence the page's rows must have room for: each one's own, what it said before it asked to be chosen again,
  // and a held one's once it is read (ZxRows.again).
  static room(rows: readonly ZxRow[]): string[] {
    return [...new Set(rows.flatMap(r => [r.say, r.kept, ZxRows.held(r) && !r.shut ? ZxRows.again(r) : undefined])
      .filter((s): s is string => !!s))];
  }
}

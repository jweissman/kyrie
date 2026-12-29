import { useEffect, useLayoutEffect, useRef } from 'react';
import type { Request } from '../../../src/creation/protocol';
import type { AttentionState } from '../../../src/presentation/attention';
import { ZxRows, type ZxRow } from './zx-rows';

// The Spectrum's lit row as the session's attention (OR-8431, OR-7613): a key or the hand lights a row at once, here,
// and the session is told it, never waited on; a screen drawn anew (a new offer, a lens put away, a page come back
// to) tells the session what it offers and lights what the session says is attended, where it is shown and nothing has
// been lit since. So the session holds the one attention across the screens, the terminal's cursor and the page's
// considered row the same, and a key draws within its frame.
export class ZxAttention {
  // How the engine is told (EngineClient.request), where there is one (set by the page: ReaderApp).
  static tell?: (request: Request) => Promise<unknown>;
  // The frame's own rows, which turn a list's pages: none the session's.
  static readonly own = (id: string): boolean => id === 'zx-more' || id === 'zx-earlier';
  // The rows a screen drawn anew offers, told; answered with the row the session says is attended, if it is among them,
  // and with one that can be taken instead of one that cannot (ZxRows.lights).
  static async offered(rows: readonly Pick<ZxRow, 'id' | 'spent' | 'shut'>[]): Promise<number> {
    const available = rows.map(r => r.id).filter(id => !ZxAttention.own(id));
    const state = await ZxAttention.tell?.({ kind: 'attention', event: { kind: 'offered', available } });
    const at = (state as AttentionState | undefined)?.attended;
    return ZxRows.lights(rows, at ? rows.findIndex(r => r.id === at) : -1);
  }
  // A row lit, told (not waited on).
  static lit(rows: readonly { id: string }[], i: number): void {
    const id = rows[i]?.id;
    if (id && !ZxAttention.own(id)) { void ZxAttention.tell?.({ kind: 'attention', event: { kind: 'attend', id } }); }
  }
  // at: the row lit, the one the screen's offer lights, and the offer itself. A new offer on a screen that stands
  // (anew) lights its own row, and is told as a screen drawn anew is.
  static use(rows: readonly ZxRow[], at: { lit: number; first: number; offer?: number | undefined },
    anew: (n: number) => void, light: (n: number) => void): void {
    const moved = useRef(false), first = useRef(at.lit), drawn = useRef(at.offer);
    useLayoutEffect(() => {
      if (drawn.current === at.offer) { return; }
      drawn.current = at.offer; moved.current = false; first.current = at.first;
      anew(at.first);
    }, [at.offer]);
    useEffect(() => {
      void ZxAttention.offered(rows).then(i => { if (i >= 0 && !moved.current) { light(i); } });
    }, [at.offer]);
    useEffect(() => {
      if (!moved.current && at.lit === first.current) { return; }
      moved.current = true;
      ZxAttention.lit(rows, at.lit);
    }, [at.lit]);
  }
}

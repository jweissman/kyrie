import { useEffect, useReducer, useRef } from 'react';
import { Attention, type AttentionEvent, type AttentionKind, type AttentionState } from '../../src/presentation/attention';

// A page's attention, as the one machine keeps it (src/presentation/attention: the owner, 2 December, OR-7180): the
// rows and the instrument send it the same events, and draw what it says. A page as it comes (its key: a step of the
// making, a frame of play) begins it again from what is offered and what is lit as it comes; a change in what is
// offered on the same page is a recomposition, which keeps what is still offered. Every event is logged where a spec
// may read it (window.__attention, the last two hundred), so that what moved the focus is named, not guessed.
export class Attending {
  static readonly kept = 200;
  static readonly patience = 5000;
  private constructor(readonly key: string | undefined, public s: AttentionState, private readonly kind: AttentionKind,
    private readonly drawn: () => void) {}
  // One event, stepped by the machine; the page drawn again if anything changed.
  readonly send = (e: AttentionEvent) => {
    const next = Attention.step(this.s, e, this.kind);
    Attending.log(e, next);
    if (next !== this.s) { this.s = next; this.drawn(); }
  };
  // A commitment still unanswered when the patience runs out.
  private readonly late = () => { if (this.s.phase === 'committed') { this.send({ kind: 'released' }); } };
  static use(key: string | undefined, available: readonly string[], lit: string | undefined, kind: AttentionKind):
  [AttentionState, (e: AttentionEvent) => void] {
    const box = useRef<Attending>(undefined), [, drawn] = useReducer((n: number) => n + 1, 0);
    if (!box.current || box.current.key !== key) {
      box.current = new Attending(key, Attention.start(available, lit), kind, drawn);
    }
    const at = box.current, offer = available.join('\n');
    useEffect(() => { at.send({ kind: 'recompose', available }); }, [offer]);
    // A commitment the engine never answered on this page is let go, as a held press is (CommitHold.ms): the page is
    // never left taking nothing.
    useEffect(() => {
      if (at.s.phase !== 'committed') { return undefined; }
      return Attending.cancel.bind(null, window.setTimeout(at.late, Attending.patience));
    }, [at.s.phase, at]);
    return [at.s, at.send];
  }
  private static cancel(timer: number) { window.clearTimeout(timer); }
  private static log(e: AttentionEvent, s: AttentionState) {
    if (typeof window === 'undefined') { return; }
    const w = window as unknown as { __attention?: unknown[] };
    const log = w.__attention ??= [];
    log.push({ t: Math.round(performance.now()), e: e.kind, ...'id' in e ? { id: e.id } : {}, phase: s.phase,
      ...s.focus ? { focus: s.focus } : {}, ...s.attended ? { attended: s.attended } : {} });
    if (log.length > Attending.kept) { log.splice(0, log.length - Attending.kept); }
  }
}

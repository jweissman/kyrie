import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { Presses, type Press } from '../../src/presentation/press';
import { PressGuard } from './press-guard';
import { PressHold } from './press-hold';

// The engine's Press on a control of the page (OR-1975): where it says hold, the control's handlers that read it at a
// press and take it at a hold (PressHold), its fill drawn while it is held (data-holding, filling over --hold: menu.css),
// and the browser's own long-press (a context menu, a callout, a selection) kept from it; where it says a press takes
// it, a press (PressGuard.once). The control is any element: a row, a card, a sign in the sky.
export interface HeldEnds { read: () => void; take: () => void }
// kept: a hold taken stays drawn taken (the owner, 28 November, evening, OR-2225: "Long-presses, if accepted, need to
// shift the row visibly into a 'committed' state … it's jarring to see the UI apparently 'lose' the progress you've
// made holding the thing"): its fill held whole and the control marked taken (data-held, data-taken) until the page
// moves on, or a few seconds pass with nothing come of it, so that it is never left looking taken.
export class HeldPress {
  static readonly kept = 3000;
  static use(press: Press | undefined, ends: HeldEnds, kept = false): Record<string, unknown> {
    const [holding, hold] = useState(false), latest = useRef(ends), ms = Presses.held(press) ? press.ms : 0;
    const [held, keep] = useState(false), timer = useRef(0);
    latest.current = ends;
    // One machine for the control while its press is the same (a step changed under it may hold it longer, or not).
    const machine = useRef<{ ms: number; m: PressHold }>(undefined);
    if (machine.current?.ms !== ms) {
      machine.current?.m.cancel();
      machine.current = { ms, m: new PressHold(ms, { read: () => latest.current.read(), holding: hold, take: () => {
        if (kept) { keep(true); window.clearTimeout(timer.current); timer.current = window.setTimeout(keep, HeldPress.kept, false); }
        latest.current.take();
      } }) };
    }
    useEffect(() => () => { machine.current?.m.cancel(); window.clearTimeout(timer.current); }, []);
    if (!Presses.held(press)) { return PressGuard.once(() => latest.current.take()); }
    return HeldPress.props(machine.current.m, holding, ms, held);
  }
  private static props(m: PressHold, holding: boolean, ms: number, held: boolean): Record<string, unknown> {
    return { 'data-press': 'hold', ...holding ? { 'data-holding': true } : {},
      ...held ? { 'data-held': true, 'data-taken': true } : {},
      style: { '--hold': `${ms}ms` } as CSSProperties,
      onPointerDown: (e: PointerEvent) => { if (e.button === 0) { m.down(e.clientX, e.clientY); } },
      onPointerMove: (e: PointerEvent) => m.move(e.clientX, e.clientY),
      onPointerUp: () => m.up(), onPointerCancel: () => m.cancel(), onPointerLeave: () => m.cancel(),
      onKeyDown: (e: KeyboardEvent) => {
        if (e.key !== 'Enter' && e.key !== ' ') { return; }
        e.preventDefault();
        if (!e.repeat) { m.down(0, 0, true); }
      },
      onKeyUp: (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); m.up(); } },
      onBlur: () => m.cancel(), onClick: () => m.clicked(),
      onContextMenu: (e: Event | { preventDefault: () => void }) => e.preventDefault() };
  }
}

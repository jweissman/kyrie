import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { Presses, type Press } from '../../src/presentation/press';
import { CommitHold } from './commit-hold';
import { PressGuard } from './press-guard';
import { PressHold } from './press-hold';
import { PressTwice } from './press-twice';

// The engine's Press on a control of the page (OR-1975): where it says hold, the control's handlers that read it at a
// press and take it at a hold (PressHold), its fill drawn while it is held (data-holding, filling over --hold: row.css)
// and, taken, kept full while the page waits on the engine's answer (data-committed, the page held: CommitHold),
// and the browser's own long-press (a context menu, a callout, a selection) kept from it; where it says a press takes
// it, a press (PressGuard.once). The control is any element: a row, a card, a sign in the sky.
// choice: the choice it reads, where a second press of it takes it as a hold does (PressTwice), by a mouse, a finger or
// the keys alike; none where only a hold does (a game kept here let go, a card face down, which a press turns over).
export interface HeldEnds { read: () => void; take: () => void; choice?: string }
export class HeldPress {
  // taken: a count that rises each time a client takes the control by a press of its own while it is armed (the
  // Spectrum's Enter again, OR-2543): committed as a hold is, then taken.
  static use(press: Press | undefined, ends: HeldEnds, taken = 0): Record<string, unknown> {
    const [holding, hold] = useState(false), [committed, commit] = useState(false), latest = useRef(ends);
    const ms = Presses.held(press) ? press.ms : 0, owner = useRef({});
    latest.current = ends;
    // One machine for the control while its press is the same (a step changed under it may hold it longer, or not).
    const machine = useRef<{ ms: number; m: PressHold }>(undefined);
    if (machine.current?.ms !== ms) {
      machine.current?.m.cancel();
      const taking = () => HeldPress.commit(owner.current, hold, commit);
      machine.current = { ms, m: new PressHold(ms, { read: () => HeldPress.pressed(latest.current, taking),
        take: () => latest.current.take(), holding: hold, commit: taking }) };
    }
    // Gone from the page, it lets go of anything it held, and of the page if it was the one taken.
    useEffect(() => () => { machine.current?.m.cancel(); CommitHold.free(owner.current); }, []);
    useEffect(() => {
      if (!taken || !Presses.held(press)) { return; }
      HeldPress.commit(owner.current, hold, commit);
      latest.current.take();
    }, [taken]);
    if (!Presses.held(press)) { return PressGuard.once(() => latest.current.take()); }
    return HeldPress.props(machine.current.m, { holding, committed }, ms);
  }
  // Pressed and let go: read, or, the choice just read, committed and taken.
  static pressed(ends: HeldEnds, commit: () => void) {
    if (ends.choice === undefined || !PressTwice.taken(ends.choice)) { ends.read(); return; }
    commit(); ends.take();
  }
  // Taken: the control drawn committed, its fill full, in the same drawing as its holding ends (no frame between
  // them shows the fill let go), and the page held until the engine answers (CommitHold).
  private static commit(owner: object, hold: (on: boolean) => void, commit: (on: boolean) => void) {
    commit(true); hold(false);
    CommitHold.hold(owner, () => commit(false));
  }
  private static props(m: PressHold, { holding, committed }: { holding: boolean; committed: boolean },
    ms: number): Record<string, unknown> {
    return { 'data-press': 'hold', ...holding ? { 'data-holding': true } : {},
      ...committed ? { 'data-committed': true, 'data-taken': true, 'aria-busy': true } : {},
      style: { '--hold': `${ms}ms` } as CSSProperties,
      onPointerDown: (e: PointerEvent) => { if (e.button === 0) { m.down(e.clientX, e.clientY, e.pointerId, e.timeStamp); } },
      onPointerMove: (e: PointerEvent) => m.move(e.clientX, e.clientY, e.pointerId),
      onPointerUp: (e: PointerEvent) => { PressTwice.heard(e.timeStamp); m.up(e.pointerId, e.timeStamp); },
      onPointerCancel: (e: PointerEvent) => m.leave(e.pointerId),
      onPointerLeave: (e: PointerEvent) => m.leave(e.pointerId),
      onKeyDown: (e: KeyboardEvent) => {
        if (e.key !== 'Enter' && e.key !== ' ') { return; }
        e.preventDefault();
        if (!e.repeat) { m.down(0, 0, 'key', e.timeStamp); }
      },
      onKeyUp: (e: KeyboardEvent) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); PressTwice.heard(e.timeStamp); m.up('key', e.timeStamp); }
      },
      onBlur: () => m.blur(document.hasFocus()),
      onClick: (e: { timeStamp: number }) => { PressTwice.heard(e.timeStamp); m.clicked(); },
      onContextMenu: (e: Event | { preventDefault: () => void }) => e.preventDefault() };
  }
}

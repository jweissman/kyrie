import { useEffect, useRef, useState, type CSSProperties } from 'react';

// How the sky goes from one constellation to the next (the owner's play, 29 November: "The sky is still too jerky/fast
// as an instrument; it should pleasantly float you between constellations, not whip you between viewports"; OR-2511):
// one slow drift, eased in and out with no overshoot, for every way the sky moves between its signs (drawn up to a sign
// and let go back to the wheel, the ring turned to the sign the rows are on, a turn settling after the hand lets go,
// the far field sliding behind them). One who asks for less motion is never moved: the view goes out and comes back
// where it is going, a cross-fade through the dark of the sky, and nothing slides.
export class SkyDrift {
  // How long a drift takes, in milliseconds (asked: about 1.2 to 2 seconds).
  static readonly ms = 1600;
  // The ease of the drift, in and out: the sine's, as a stylesheet's cubic-bezier (its control points' y within 0 and
  // 1, so that nothing overshoots and comes back), and as the script's own (at), the same curve.
  static readonly curve = 'cubic-bezier(.37, 0, .63, 1)';
  static at(k: number): number { return k <= 0 ? 0 : k >= 1 ? 1 : (1 - Math.cos(Math.PI * k)) / 2; }
  // For less motion: how long the view takes to go out, and again to come back.
  static readonly fade = 220;
  // What the observatory sets for its stylesheet (creation.css: the lens, the ring's layers, the fade).
  static style(): CSSProperties {
    return { '--sky-drift': `${SkyDrift.ms}ms`, '--sky-ease': SkyDrift.curve, '--sky-fade': `${SkyDrift.fade}ms` } as CSSProperties;
  }
  // The view shown, and whether it is going out: the view asked for at once, unless the move is to be cross-faded (less
  // motion, and no hand turning it), when the one shown goes out, is changed while out of sight, and comes back.
  // same: the view's identity, so that a view asked again as it stands is no move.
  static useShown<T>(view: T, same: string, fade: boolean): [T, boolean] {
    const kept = useRef({ view, same }), latest = useRef({ view, same }), timer = useRef(0);
    const [out, go] = useState(false);
    latest.current = { view, same };
    if (!fade) { kept.current = { view, same }; }
    useEffect(() => SkyDrift.cancel.bind(null, timer), []);
    useEffect(() => {
      if (!fade || same === kept.current.same) { return; }
      go(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => { kept.current = latest.current; go(false); }, SkyDrift.fade);
    }, [same, fade]);
    return [kept.current.view, fade && out];
  }
  static cancel(timer: { current: number }) { window.clearTimeout(timer.current); }
  // A value drifting to its target over the drift's time, frame by frame (the sky's canvas: its far field's slide):
  // from wherever it stands when the target changes, never jumping; at once for less motion.
  static toward(at: number, state: { from: number; to: number; since: number; now: number }, target: number,
    still: boolean): number {
    if (target !== state.to) { state.from = state.now; state.to = target; state.since = at; }
    const k = still ? 1 : Math.min(1, (at - state.since) / SkyDrift.ms);
    state.now = state.from + (state.to - state.from) * SkyDrift.at(k);
    return state.now;
  }
}

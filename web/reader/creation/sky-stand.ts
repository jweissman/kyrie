import { useEffect, useRef } from 'react';

// Where the sky behind a page stands, in its own units: how far it has glided (pan, drifted to: SkyDrift) and how far
// the hand has turned it since (follow, as it is).
export interface Stood { pan: number; follow: number }
// The making's one sky (OR-13303) is the frame's and is drawn by it (SkyCanvas.Behind); an instrument read through it
// (the signs' ring) turns it from wherever it stands, and leaves it there for the steps after: a sky of the
// instrument's own had come and gone with its step, its stars elsewhere than on the page before.
export class SkyStand {
  private static at: Stood = { pan: 0, follow: 0 };
  static now(this: void): Stood { return SkyStand.at; }
  // turned: the instrument's own turn, or none where it has a sky of its own (a phone's window) or nothing may move.
  static use(turned?: Stood) {
    const from = useRef<Stood>(undefined), { pan, follow } = turned ?? {};
    useEffect(() => {
      if (pan === undefined || follow === undefined) { return; }
      const { at } = SkyStand, first = from.current ??= { pan: at.pan - pan, follow: at.follow - follow };
      SkyStand.at = { pan: first.pan + pan, follow: first.follow + follow };
    }, [pan, follow]);
  }
}

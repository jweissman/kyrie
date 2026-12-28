import { useEffect, useRef } from 'react';
import { SkyDrift } from './sky-drift';

// How far the sky has been turned, in its own units: glided (pan, drifted to: SkyDrift) and by the hand since (follow,
// as it is).
export interface Stood { pan: number; follow: number }
// Where the one sky stands at a moment: how far it is turned, and the seconds of its own slow drift.
export interface Standing { pan: number; t: number }
// The making's one sky (OR-13303) is the frame's and is drawn by it (Backdrop): its stars and the galaxy's band
// (SkyCanvas), and the title's sparks come to rest among them (EmberWay, DR-533). Both ask here where it stands, so
// that they turn as one. An instrument read through it (the signs' ring) turns it from wherever it stands, and leaves
// it there for the steps after: a sky of the instrument's own had come and gone with its step, its stars elsewhere
// than on the page before.
export class SkyStand {
  private static turned: Stood = { pan: 0, follow: 0 };
  private static readonly drift = { from: 0, to: 0, since: 0, now: 0 };
  private static since?: number;
  // Drifted by time, not by frame, and by one clock for the page's life: the same at any rate of frames, and a page
  // come to finds its stars where the page before had them. still: for less motion, turned at once and never drifting.
  static at(this: void, now: number, still: boolean): Standing {
    const { pan, follow } = SkyStand.turned, since = SkyStand.since ??= now;
    return { pan: SkyDrift.toward(now, SkyStand.drift, pan, still) + follow, t: still ? 0 : (now - since) / 1000 };
  }
  static now(this: void): Stood { return SkyStand.turned; }
  // turned: the instrument's own turn, or none where it has a sky of its own (a phone's window) or nothing may move.
  static use(turned?: Stood) {
    const from = useRef<Stood>(undefined), { pan, follow } = turned ?? {};
    useEffect(() => {
      if (pan === undefined || follow === undefined) { return; }
      const at = SkyStand.turned, first = from.current ??= { pan: at.pan - pan, follow: at.follow - follow };
      SkyStand.turned = { pan: first.pan + pan, follow: first.follow + follow };
    }, [pan, follow]);
  }
}

import { useEffect, useState } from 'react';
import { ZxSky } from './zx-sky';

// The Spectrum's juice, subtle (the owner, 29 November: "We should think of ways to do subtle versions of modern juice:
// screen shake etc."; OR-3057): each a moment the engine says happened (a blow that struck, a heavy blow taken, a level
// gained: Frame.combat's struck, the telling's levelled), drawn once by the client and never again for the same
// moment (a screen drawn again for a lit row, a page of the menu, does not play it twice). None of it under reduced
// motion; none of it moves a row or the words being read (the painting shakes, a foe's sprite turns, a number rises
// over the sprite, the border pulses), and each is brief and whole steps, never a fade or a strobe.
export class ZxJuice {
  private static readonly played = new Set<string>();
  // Whether a moment is to be played now: the first time it is asked, and never under reduced motion.
  static once(key: string): boolean {
    if (ZxSky.still() || ZxJuice.played.has(key)) { return false; }
    ZxJuice.played.add(key);
    if (ZxJuice.played.size > 400) { ZxJuice.played.delete(ZxJuice.played.values().next().value!); }
    return true;
  }
  // A moment played for ms: true from its first drawing until then, once for its key (none for no key).
  static use(key: string | undefined, ms: number): boolean {
    const [on, set] = useState(false);
    useEffect(() => {
      if (!key || !ZxJuice.once(key)) { return; }
      set(true);
      const off = setTimeout(() => set(false), ms);
      return clearTimeout.bind(globalThis, off);
    }, [key]);
    return on;
  }
  // A moment played as whole steps (n of them, each so long), once for its key: the step it stands at, else -1. The
  // client steps it, never the sheet (the Spectrum's stylesheet animates nothing: test/small/no-flash).
  static steps(key: string | undefined, n: number, each: number): number {
    const [at, set] = useState(-1);
    useEffect(() => {
      if (!key || !ZxJuice.once(key)) { return; }
      let i = 0;
      set(0);
      const tick = setInterval(() => { i++; set(i < n ? i : -1); if (i >= n) { clearInterval(tick); } }, each);
      return clearInterval.bind(globalThis, tick);
    }, [key]);
    return at;
  }
  // The painting's shake, a step at a time: a quarter of a cell and less each way, in cells.
  static readonly shake: readonly [number, number][] = [[0.25, 0], [-0.1875, 0.125], [0.125, -0.0625],
    [-0.0625, 0], [0.03125, 0]];
  // How long each lasts (milliseconds): a struck foe's inverse, the number rising, the shake, the border's pulse.
  static readonly ms = { struck: 180, number: 150, shake: 70, pulse: 420 };
  // Forgotten (a spec's).
  static reset() { ZxJuice.played.clear(); }
}

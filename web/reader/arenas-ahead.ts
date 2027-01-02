import { useEffect, useState } from 'react';
import type { ReaderApp } from './reader-app';

// The arenas' page begun before the title's sword is pressed (OR-14392): two seconds went by with nothing seen from the
// press to the first step, and it is the first thing that anyone meets who plays there. So it is laid out unseen once
// the title has stood a while with nobody at anything, or as soon as the sword is pointed at or come to by the keys. It
// makes all that it needs, draws nothing, and begins as it is shown (ArenasMain). Not where there is little to do it
// by: a phone, whoever asks for less to be sent, or a page opened from a file, whose frames cannot tell each other
// apart.
export class ArenasAhead {
  static readonly page = 'arenas/index.html';
  // What is said to it as it is shown.
  static readonly shown = { kyrie: 'arenas-shown' } as const;
  private static readonly mark = '[data-action="arenas"]';
  // How long the title has stood with no press of anything, in milliseconds.
  private static readonly stands = 2000;
  private static get spares(): boolean {
    const { connection } = navigator as { connection?: { saveData?: boolean } };
    return location.protocol === 'file:' || !!connection?.saveData || matchMedia('(pointer: coarse)').matches;
  }
  // Whoever waits on the title, until it is time or the title is left.
  private until = 0;
  private constructor(private readonly begins: () => void) {
    for (const [what, hears] of this.all) { window.addEventListener(what, hears); }
    this.again();
  }
  private readonly toward = ({ target }: Event): void => {
    if (target instanceof Element && target.closest(ArenasAhead.mark)) { this.begins(); }
  };
  private readonly again = (): void => {
    clearTimeout(this.until);
    this.until = window.setTimeout(this.begins, ArenasAhead.stands);
  };
  private readonly all = [['pointerover', this.toward], ['focusin', this.toward], ['pointerdown', this.again],
    ['keydown', this.again]] as const;
  private ends(): void {
    clearTimeout(this.until);
    for (const [what, hears] of this.all) { window.removeEventListener(what, hears); }
  }
  // Whether it is to be there by now. Put away, it is let go, and begun anew when the title has stood again.
  static use({ state: { phase, entry } }: ReaderApp): boolean {
    const [ahead, setAhead] = useState(false), stands = phase === 'title' && !entry;
    useEffect(() => {
      if (!stands || ArenasAhead.spares) { return undefined; }
      const waits = new ArenasAhead(setAhead.bind(undefined, true));
      return waits.ends.bind(waits);
    }, [stands]);
    useEffect(() => stands ? undefined : setAhead.bind(undefined, false), [stands]);
    return ahead && phase === 'title';
  }
}

import { useEffect, useState } from 'react';
import type { CombatScreen } from '../../../src/presentation/screen-types';
import { RoundBeats, type Beat, type FightSeen } from '../../../src/ui/round-beats';

// A beat being shown: which, and the fight as it stood when it had fallen.
export interface Playing { beat: Beat; seen: CombatScreen }

// A round played on the page blow by blow (OR-11158, DR-401; the owner, 24 December: "It's very flat and boring … it
// just needs a lot more energy"): who strikes leans to it, who is struck is knocked back, what it cost rises off them
// and their bar falls then, and the telling grows by its line. A press or a key goes straight to the end of it, and does
// what it does: nothing waits on the play. One who asks for less motion is shown the round's end at once, as is a page
// drawn without a window. Nothing changes its colour (DR-035).
export class FightPlay {
  // A beat's length: shorter where many are to be shown (a fight fought on for some rounds), never so short as to be
  // unread, the whole of them within a few seconds. A fight that plays itself says its own (CombatScreen.watched).
  static readonly ms = { beat: 520, least: 180, whole: 3600 };
  static lasts(beats: number): number {
    return Math.max(FightPlay.ms.least, Math.min(FightPlay.ms.beat, FightPlay.ms.whole / Math.max(1, beats)));
  }
  // The last exchange shown of what came since each choice, so that a page drawn again plays nothing twice.
  private static readonly shown = new WeakMap<FightSeen, number>();
  private static still(): boolean {
    return typeof matchMedia !== 'function' || matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  static use(combat: CombatScreen, since?: FightSeen): Playing | undefined {
    const [, redraw] = useState(0), last = combat.exchanges.at(-1)?.n ?? -1;
    const all = FightPlay.still() ? [] : RoundBeats.of(combat, since);
    const beat = all.find(b => b.n > (FightPlay.shown.get(since!) ?? -1)), ms = combat.watched?.beat ?? FightPlay.lasts(all.length);
    useEffect(() => {
      if (!beat || !since) { return undefined; }
      const on = (n: number) => { FightPlay.shown.set(since, n); redraw(x => x + 1); };
      const skip = on.bind(undefined, last), timer = setTimeout(on, ms, beat.n);
      window.addEventListener('pointerdown', skip, true); window.addEventListener('keydown', skip, true);
      return () => {
        clearTimeout(timer);
        window.removeEventListener('pointerdown', skip, true); window.removeEventListener('keydown', skip, true);
      };
    }, [since, beat?.n, last]);
    return beat && { beat, seen: RoundBeats.at(combat, beat) };
  }
  // What of a fight that plays itself is one page to the hand and the keys (PressGuard, ZxScreen's lit row): its showing
  // and its rows, whichever blow is being told. A press on Pause spanning a blow had been taken for one made on the
  // page before, and the row the keys were on was let go at every blow. None, for any other fight.
  static page(combat: CombatScreen | undefined): string | undefined {
    const w = combat?.watched;
    return w && !combat.outcome ? `watched:${w.showing}:${w.rows.map(r => r.id + r.label).join()}` : undefined;
  }
  // How one is drawn in a beat: leaning to the blow, struck by it, struck hard. Told apart from the beat before, so that
  // one struck twice running starts twice.
  static marks(beat: Beat | undefined, id: string): string {
    if (!beat) { return ''; }
    const came = RoundBeats.on(beat, id), struck = came !== undefined && came !== 'missed';
    const marks = [beat.actor === id ? ' leans' : '', struck ? ' struck' : '', struck && came.heavy ? ' hard' : ''].join('');
    return marks && `${marks}${beat.n % 2 ? ' again' : ''}`;
  }
  // What the beat did to one, rising off them: how much it cost, or that it missed.
  static Cost({ beat, id }: { beat?: Beat | undefined; id: string }) {
    const came = beat && RoundBeats.on(beat, id);
    if (!came) { return null; }
    return <span className={`cost${came !== 'missed' && came.heavy ? ' hard' : ''}`} key={beat.n} aria-hidden="true">
      {came === 'missed' ? 'miss' : `−${came.amount}`}</span>;
  }
}

import { ModuleWriter } from 'kyr-lang';
import type { Campaign } from '../../src/campaign/campaign';
import type { Screen } from '../../src/presentation/screen-types';
import { WarningWait } from '../../src/presentation/warning-wait';
import { Knowing } from '../../src/presentation/knowing';

// A told time is a promise the world keeps (OR-10192; impatient-presser-v3-1, P68-P85): what the page says will come
// on in so many minutes (WarningWait: a beast on the company, a charge going off) is the world's warning
// (inhabitants.kyr's warned, patience), kept where the company stays: stayed past its time and a watch more, whoever
// warned has come on or let the company be (calmed, paid, given a word: it tolerates the company, though the warning's
// own fact stands). Gone from there, the promise is let go with the warning (temper_let_go).
export class ToldTimes {
  private promised?: { id: string; at: string; due: number; said: string };
  // The breach of the promise held, as the page stands after a turn; and the promise the page makes now, held.
  kept(c: Campaign, screen: Screen): string[] {
    const now = ToldTimes.minutes(c), here = screen.place.id, p = this.promised, out: string[] = [];
    if (p && here === p.at && now > p.due + 10 && Knowing.warns(c, p.id)
      && c.world.test(ModuleWriter.call('able', p.id)) && !ToldTimes.lets(c, p.id)) {
      out.push(`told "${p.said}", and nothing came of it`);
      this.promised = undefined;
    }
    if (p && here !== p.at) { this.promised = undefined; }
    const w = screen.warned;
    if (w?.id && (this.promised?.id !== w.id || this.promised.at !== here)) {
      this.promised = { id: w.id, at: here, due: now + w.left, said: WarningWait.said(w, screen) };
    }
    return out;
  }
  private static lets({ world, playerActor }: Campaign, id: string): boolean {
    return world.relates('tolerates') && world.test(ModuleWriter.call('tolerates', id, playerActor ?? 'party'));
  }
  static minutes(c: Campaign): number {
    return c.world.number(ModuleWriter.call('watch', 'clock')) * 10 + (c.readout.minutes ?? 0);
  }
}

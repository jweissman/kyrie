import type { Changed } from '../fight-change';
import { Words } from './words';

// How hurt someone is, the one reading of it for every client and every page (OR-13517; the owner, 29 December: "We
// should never display HP as "x of y" -- it should always be a meter in the "health" color, only visible if injured").
// A client that can draw draws the meter (the page's HealthMeter, the Spectrum's bars, the terminal's blocks); a row's
// sentence, and a reader, have the word. Of one who is whole there is neither.
export interface Bodied { hp: number; maxHp: number }
export class Hurt {
  // The word for it: "hurt", "badly hurt", "near death"; "down" of one with nothing left.
  static word(of: Bodied): string | undefined { return this.whole(of) ? undefined : Words.hurt(of.hp, of.maxHp); }
  // How much is left, of a hundred.
  static left(of: Bodied): number | undefined {
    return this.whole(of) ? undefined : Math.max(0, 100 * of.hp / Math.max(1, of.maxHp));
  }
  // As much as can be seen of a foe, which is its word's and not its count (the owner, 7 November: what one can see,
  // not what one counts).
  static seen(of: Bodied): number | undefined { return this.bands[this.word(of) ?? '']; }
  // What it cost one of the company, in words: how they stand now, and the harm taken and the mending had where any
  // was ("Tam badly hurt, 19 taken, 10 mended"; "Wenna Hale down"; "Tam unhurt").
  static cost(c: Changed, f: { name: string; hp: number; maxHp: number; down?: boolean }): string {
    if (f.hp <= 0 || f.down) { return `${f.name} down`; }
    const now = `${f.name} ${this.word(f) ?? 'unhurt'}`;
    if (!c.wounded && !c.healed) { return now; }
    // Felled, and lifted after (a bout's yield, mercy): said, so that the sum adds up (careful-reader-v3-6, P76:
    // "Sibyl near death, 12 taken", her twelve all lost and one given back unsaid).
    const left = c.before - c.wounded + c.healed, rose = left <= 0 && f.hp > 0;
    return [now, ...c.wounded ? [`${c.wounded} taken`] : [],
      ...c.healed ? [`${c.healed} mended`] : [], ...rose ? ['felled, and came round'] : []].join(', ');
  }
  private static readonly bands: Record<string, number> = { hurt: 75, 'badly hurt': 45, 'near death': 15, down: 0 };
  private static whole(of: Bodied): boolean { return of.hp >= of.maxHp; }
}

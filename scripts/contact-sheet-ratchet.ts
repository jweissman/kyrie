import { join } from 'node:path';
import type { SheetShot } from './contact-sheet-camera';
import { Ratchets } from './ratchet-ledger';

// The contact sheets' contrast as a ratchet (OR-506, the coordinator's call of 24 November): the lines below WCAG AA
// over every page of a whole run may only fall. Kept by the run's sizes (each set of sizes pictures other lines), and
// held only where the run is whole (every walk, full motion): a run of some walks for a page change's own sheet says
// its count and holds nothing. A run that finds more than the kept count fails; one that finds fewer says so, and
// --update writes the lower count.
//   ratchets.json: contrast.<sizes> holds the lines below AA
export class SheetRatchet {
  static readonly file = join(import.meta.dir, '..', 'ratchets.json');
  static kept(file = this.file): Record<string, number> {
    return Ratchets.group('contrast', file);
  }
  // Whether the run holds: its count against the kept one for its sizes, said; a new size set kept as it is found.
  static hold(sizes: string, failing: number, at: { whole: boolean; update: boolean; ledger?: string }): boolean {
    if (!at.whole) { console.log(`contrast: ${failing} lines below AA (some walks only: no ratchet)`); return true; }
    const file = at.ledger ?? this.file, kept = this.kept(file), was = kept[sizes];
    if (was !== undefined && failing > was) {
      console.log(`contrast: ${failing} lines below AA at ${sizes}, more than the ${was} kept (OR-506: it may only fall)`);
      return false;
    }
    if (was === undefined || (failing < was && at.update)) {
      Ratchets.update({ [`contrast.${sizes}`]: { direction: 'min', value: failing } }, file);
    }
    console.log(`contrast: ${failing} lines below AA at ${sizes}${was === undefined ? ', kept' : `, ${was} kept`}`
      + `${was !== undefined && failing < was && !at.update ? ' (--update keeps the lower)' : ''}`);
    return true;
  }
  // A place's head (its name, where and when, its purse) held at AA on every page pictured, whole run or not (the
  // external review of 29 November, OR-2485: they had stood at 1.5:1 over a bright sky at 820 by 1180, until the frame
  // reserved them a band): none may fall below it, a count of none being the ratchet's floor.
  static heads(shots: SheetShot[]): boolean {
    const below = shots.flatMap(s => (s.contrast?.heads ?? []).map(l => `${s.file}: ${l.where} "${l.text}" ${l.ratio}:1`));
    for (const line of below) { console.log(`contrast: a place's head below AA (OR-2485) ${line}`); }
    return !below.length;
  }
}

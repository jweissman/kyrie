import { Canon } from '../canon/canon';
import { DeepSounds, type Band } from './deep/deep-sounds';
import { WrittenKyr } from './written-kyr';

// Who lives in a makers' work, told from the rooms beside theirs before they are met, as the deep sites tell their own
// (DeepSounds): the same sounds and signs, by temperament and kind, so that the way in to them carries the page's
// forecast of the fight in there, and the gold is kept off one that could end the company (Marks.dreaded). The works
// had told of theirs only by a sign that one who reads woodcraft sees: a wyvern in a tower's ring-room killed a first
// company with no word before it (OR-10761; the owner's playtest of 28 December).
// Only what falls on the company, lies in wait for it or keeps its ground: the wary and the peaceable are left to be
// met.
export class RegionDwellers {
  static readonly told: ReadonlySet<string> = new Set(['savage', 'territorial', 'ambush']);
  // Those the work's plan wrote, each in the room it was written in.
  static written(kyr: WrittenKyr): string[] {
    return kyr.dwellers().filter(d => this.told.has(d.temperament)).flatMap(d => this.lines(kyr, { id: d.id,
      room: d.room, temperament: d.temperament,
      ...d.species ? { kind: Canon.creature(d.species).type } : { person: true } }));
  }
  // One of them, told from every place a way of the work leads from its room to.
  static lines(kyr: WrittenKyr, band: Band): string[] { return DeepSounds.beside(band, kyr.beside(band.room), true); }
}

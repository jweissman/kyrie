import type { Turn } from './dive-told';

interface Deeds { struck: number; took: number; felled: number; before: number; mended: number; turns: number }
// What each of the four has done in a dive, by what was seen of it: so it is told at its end, and not by a score.
export class DiveDeeds {
  private readonly all = new Map<string, Deeds>();
  private of(id: string): Deeds {
    const had = this.all.get(id) ?? { struck: 0, took: 0, felled: 0, before: 0, mended: 0, turns: 0 };
    this.all.set(id, had);
    return had;
  }
  saw({ by, came, at, meant, stands }: Turn): void {
    const ours = new Set(stands.filter(s => s.ours).map(s => s.id)), mine = this.of(by);
    mine.turns++;
    if (meant && at && ours.has(at)) { this.of(at).before++; }
    for (const { id, lost = 0, mended = 0, falls } of came) {
      if (ours.has(id)) { this.of(id).took += lost; mine.mended += id === by ? 0 : mended; }
      else { mine.struck += lost; mine.felled += Number(!!falls); }
    }
  }
  // What one of them did, the most telling of it alone.
  told(id: string): string {
    const { took, felled, before, mended, struck } = this.of(id), out: string[] = [];
    if (before) { out.push(`stood in the way of ${before} ${before === 1 ? 'blow' : 'blows'}`); }
    if (mended) { out.push(`mended ${mended}`); }
    out.push(felled ? `felled ${felled}` : `struck for ${struck}`, `took ${took}`);
    return out.join(', ');
  }
}

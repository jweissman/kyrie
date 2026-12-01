import type { Member, Setting } from './protocol';

// Where the past is unasked (every drawn country: OR-2227), a life's reason for coming is drawn among those that fit
// its calling and its standing, by who the life is (the owner, 30 November: "I'm bored to tears with the opening
// (copying the writing)": every life of the reference country had begun with the brothers' letter, its first origin).
export class Circumstances {
  static drawing(setting: Setting): boolean { return !!setting.offers?.unasked?.includes('before'); }
  static fitting(setting: Setting, m: Member): NonNullable<Setting['origins']> {
    const standing = m.standing ?? 'hero';
    return (setting.origins ?? []).filter(o => (!o.fits?.callings || o.fits.callings.includes(m.classId ?? ''))
      && (!o.fits?.standings || o.fits.standings.includes(standing)));
  }
  // Which of n, by the life: its key's hash mixed whole (FNV-1a and a final avalanche), so that every letter of a name
  // moves the draw.
  static drawn(key: string, m: Member, n: number): number {
    let h = 0x811c9dc5;
    for (const ch of `${key}|${m.name ?? ''}|${m.standing ?? ''}|${m.sign ?? ''}`) {
      h = Math.imul(h ^ ch.charCodeAt(0), 0x01000193) >>> 0;
    }
    h = Math.imul(h ^ (h >>> 16), 0x45d9f3b) >>> 0;
    return ((h ^ (h >>> 16)) >>> 0) % n;
  }
}

// What is measured of a sentence said aloud (Scansion), each a share between nought and one, and which way is worse.
// Each was tried against prose that is good in the mouth (SoundCensus, --against) before it was kept: a measure the
// game's prose and that prose do not differ on is reported and holds nothing.
import type { Sounded } from './scansion';

export type Measure = 'dense' | 'clash' | 'shut' | 'heavy' | 'short' | 'hard' | 'hiss' | 'dull';
export class Measures {
  // dense: beats to the syllable (a line with no light syllables between its beats is all blows).
  // clash: beats that fall one upon the next, of those that follow another.
  // shut: beats on a syllable a consonant shuts. heavy: on one that two shut.
  // short: beats on a short vowel. hard, hiss: consonants stopped without voice; hissing ones.
  // dull: consonants that do not sound of themselves.
  static readonly names: Measure[] = ['dense', 'clash', 'shut', 'heavy', 'short', 'hard', 'hiss', 'dull'];
  static of(s: Sounded): Record<Measure, number> {
    const beats = Math.max(1, s.beats), sounds = Math.max(1, s.consonants);
    return { dense: s.beats / Math.max(1, s.syllables), clash: s.clashes / Math.max(1, s.beats - 1),
      shut: 1 - s.open / beats, heavy: s.heavy / beats, short: 1 - s.long / beats, hard: s.hard / sounds,
      hiss: s.hiss / sounds, dull: 1 - s.sonorant / sounds };
  }
  static value(m: Measure, s: Sounded): number { return this.of(s)[m]; }
  // A sentence long enough to have a rhythm, and read nearly whole.
  static readonly least = 8;
  static fit(s: Sounded): boolean { return s.syllables >= this.least && s.unknown <= 1 && s.beats > 1; }
  static mean(of: number[]): number { return of.reduce((a, b) => a + b, 0) / Math.max(1, of.length); }
  // The value a given share of them fall under.
  static under(of: number[], share: number): number {
    const sorted = [...of].sort((a, b) => a - b);
    return sorted[Math.min(sorted.length - 1, Math.floor(share * sorted.length))] ?? 0;
  }
  // How often one drawn from the first is greater than one drawn from the second: a half where they do not differ.
  static apart(a: number[], b: number[]): number {
    const sorted = [...b].sort((x, y) => x - y);
    let wins = 0;
    for (const v of a) { wins += this.below(sorted, v) + (this.below(sorted, v, true) - this.below(sorted, v)) / 2; }
    return wins / Math.max(1, a.length * b.length);
  }
  // How many of a sorted list are below a value (or, with: at or below it).
  private static below(sorted: number[], v: number, withIt = false): number {
    let lo = 0, hi = sorted.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (sorted[mid]! < v || (withIt && sorted[mid] === v)) { lo = mid + 1; } else { hi = mid; }
    }
    return lo;
  }
}

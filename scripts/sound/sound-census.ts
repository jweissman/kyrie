#!/usr/bin/env bun
// The game's prose heard, not read (OR-8555, OR-9502; the owner, 28 December: "our prose has monstrous mouthfeel and
// very little phonaesthetics -- we should try to find ways to measure sonority"; DR-525). Every sentence of what every
// first hour meets is said by the pronouncing dictionary (Phones), scanned (Scansion), and counted three ways, each an
// editor's worklist and a ratchet (test/small/sound):
// - leaden: half its syllables or more take a beat, and three beats in ten or more fall on a syllable two consonants
//   shut ("Oak and holly come down to the last field of Grovewatch"): all blows and no air;
// - jingles: a short sentence in which two words end alike by accident ("Then stand where the ladder lands");
// - staccato: three sentences running, in one telling, of seven syllables or fewer.
// Each was kept because it tells the game's prose from prose that is good in the mouth: twelve books (Dunsany's The
// Gods of Pegāna, Time and the Gods, A Dreamer's Tales and The Sword of Welleran; Morris's The Wood Beyond the World;
// Malory; Stevenson's Kidnapped and Treasure Island; Kipling's Puck of Pook's Hill; Grahame's The Wind in the Willows;
// MacDonald's The Princess and the Goblin; Conrad's Heart of Darkness), 28,000 sentences read the same way
// (SoundCensus.reference; --against reads any others). What was tried and did not tell them apart is reported and
// holds nothing: the share of beats on a long vowel, of consonants that sound of themselves, of hissing ones. The
// game's vowels and consonants are English's own; its rhythm is not.
//   bun scripts/sound/sound-census.ts [--all] [--show=leaden|jingles|staccato] [--top=30] [--json] [--against <txt>…]
import '../../src/boot/preload';
import { HeardProse, type Heard } from './heard';
import { Measures, type Measure } from './measures';

export type Fault = 'leaden' | 'jingles' | 'staccato';
export interface Sound { leaden: Heard[]; jingles: Heard[]; staccato: Heard[][] }
export class SoundCensus {
  // The reference prose's own readings (28 December 2026): each measure's mean over its sentences of eight syllables
  // or more; syllables to the sentence; and, in a hundred sentences, how many are leaden, jingle, or begin a staccato
  // run, with the most any one of the twelve books has.
  static readonly reference = { dense: 0.411, clash: 0.236, heavy: 0.186, hard: 0.183, hiss: 0.14, short: 0.437,
    dull: 0.624, shut: 0.798, breath: 27.6, leaden: 2.5, jingles: 0.32, staccato: 0.87,
    most: { leaden: 4.7, jingles: 0.7, staccato: 2.2 } };
  static leaden(h: Heard): boolean {
    const s = h.sounded;
    return Measures.fit(s) && Measures.value('dense', s) >= 0.5 && Measures.value('heavy', s) >= 0.3;
  }
  // By accident: a short sentence has no room for a rhyme meant.
  static jingles(h: Heard): boolean { return h.sounded.chimes.length > 0 && h.sounded.syllables <= 12; }
  private static brief(h: Heard): boolean { return h.sounded.syllables > 0 && h.sounded.syllables <= 7; }
  // Each run of three brief sentences or more that follow one another in one telling.
  static staccato(heard: Heard[]): Heard[][] {
    const runs: Heard[][] = [];
    let run: Heard[] = [];
    heard.forEach((h, i) => {
      const before = heard[i - 1], on = !!before && before.file === h.file && before.telling === h.telling;
      if (!on || !this.brief(h)) { if (run.length >= 3) { runs.push(run); } run = []; }
      if (this.brief(h)) { run.push(h); }
    });
    return run.length >= 3 ? [...runs, run] : runs;
  }
  static of(heard: Heard[]): Sound {
    return { leaden: heard.filter(h => this.leaden(h)), jingles: heard.filter(h => this.jingles(h)),
      staccato: this.staccato(heard) };
  }
  private static kept?: Sound;
  // What every first hour meets, read once.
  static firstHour(): Sound { return this.kept ??= this.of(HeardProse.corpus(true)); }
  // Each measure's mean over the sentences long enough to scan, and the syllables to a sentence.
  static readings(heard: Heard[]): Record<Measure | 'breath', number> {
    const fit = heard.filter(h => Measures.fit(h.sounded));
    const means = Object.fromEntries(Measures.names.map(m =>
      [m, Measures.mean(fit.map(h => Measures.value(m, h.sounded)))]));
    return { ...means, breath: Measures.mean(heard.map(h => h.sounded.syllables)) } as Record<Measure | 'breath', number>;
  }
  // In a hundred sentences, how many are at each fault.
  static rates(heard: Heard[]): Record<Fault, number> {
    const s = this.of(heard), all = Math.max(1, heard.length) / 100;
    return { leaden: s.leaden.length / all, jingles: s.jingles.length / all, staccato: s.staccato.length / all };
  }
}
if (import.meta.main) {
  const { SoundReport } = await import('./sound-report');
  SoundReport.run(process.argv.slice(2));
}

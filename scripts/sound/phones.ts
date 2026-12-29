// How an English word is said: its sounds and their stress, from the CMU pronouncing dictionary (134,000 words in
// ARPAbet, a vowel's digit its stress), and its syllables by the greatest onset English allows. No model of a mouth is
// needed to tell a beat from a light syllable, an open one from a shut one, or a hard consonant from a soft: the
// dictionary says how each word is said, and the rest is counting (the owner, 28 December: "I feel like that requires
// extensive NLP if not modelling vocal tracts? But maybe there's some baseline checks we can do"; OR-8555).
// A word the dictionary lacks is tried without its ending, then as two words run together (Grovewatch: grove, watch),
// as most of the game's own names are; one still unknown is said to be, and whoever counts leaves it out.
import { dictionary } from 'cmu-pronouncing-dictionary';

// stress: 1 the word's own beat, 2 a lesser one, 0 none. coda: the consonants that shut it; none, it is open.
export interface Syllable { vowel: string; stress: number; onset: string[]; coda: string[] }
export class Phones {
  // Vowels held or gliding, which ring; the rest are short.
  static readonly long = new Set(['AA', 'AO', 'AW', 'AY', 'EY', 'IY', 'OW', 'OY', 'UW', 'ER']);
  // Consonants stopped without voice, the hardest in the mouth; and the hissing ones.
  static readonly hard = new Set(['P', 'T', 'K', 'CH']);
  static readonly hiss = new Set(['S', 'Z', 'SH', 'ZH', 'CH', 'JH']);
  // Those that sound of themselves: glides, liquids and nasals.
  static readonly sonorant = new Set(['W', 'Y', 'L', 'R', 'M', 'N', 'NG']);
  // The onsets of more than one consonant that begin an English syllable.
  private static readonly onsets = new Set(['P L', 'P R', 'B L', 'B R', 'T R', 'D R', 'K L', 'K R', 'G L', 'G R', 'F L',
    'F R', 'TH R', 'SH R', 'S P', 'S T', 'S K', 'S M', 'S N', 'S L', 'S W', 'S F', 'T W', 'D W', 'K W', 'G W', 'TH W',
    'HH W', 'P Y', 'B Y', 'K Y', 'F Y', 'M Y', 'HH Y', 'V Y', 'S P L', 'S P R', 'S T R', 'S K R', 'S K W', 'S P Y',
    'S K Y']);
  // An ending the dictionary may lack a word with, and the sounds it adds.
  private static readonly endings: [string, string[]][] = [['’s', []], ['\'s', []], ['s', ['Z']], ['es', ['IH0', 'Z']],
    ['ed', ['D']], ['ing', ['IH0', 'NG']], ['ly', ['L', 'IY0']], ['er', ['ER0']], ['est', ['IH0', 'S', 'T']]];
  private static readonly known = new Map<string, string[] | undefined>();
  static vowel(sound: string): boolean { return /\d$/.test(sound); }
  // A word's sounds, the vowels with their stress; undefined where no reading of it is known.
  static of(word: string): string[] | undefined {
    const w = word.toLowerCase().replace(/’/g, '\'').replace(/^'+|'+$/g, '');
    if (!this.known.has(w)) { this.known.set(w, this.read(w)); }
    return this.known.get(w);
  }
  private static read(w: string): string[] | undefined {
    const whole = this.listed(w) ?? this.ended(w);
    if (whole) { return whole; }
    // A word of two joined by a hyphen, or run together.
    const parts = w.includes('-') ? w.split('-').filter(Boolean) : this.joined(w);
    const said = parts?.map(p => this.listed(p) ?? this.ended(p));
    return said?.length && said.every(Boolean) ? said.flatMap((s, i) => i ? this.lesser(s!) : s!) : undefined;
  }
  private static listed(w: string): string[] | undefined {
    return Object.hasOwn(dictionary, w) ? dictionary[w]!.split(' ') : undefined;
  }
  private static ended(w: string): string[] | undefined {
    for (const [end, sounds] of this.endings) {
      const stem = w.endsWith(end) && w.length > end.length + 2 ? this.listed(w.slice(0, -end.length)) : undefined;
      if (stem) { return [...stem, ...sounds]; }
    }
    return undefined;
  }
  // The two words a compound is made of, each of three letters or more, the first split that reads.
  private static joined(w: string): string[] | undefined {
    for (let at = 3; at <= w.length - 3; at++) {
      const parts = [w.slice(0, at), w.slice(at)];
      if (parts.every(p => this.listed(p))) { return parts; }
    }
    return undefined;
  }
  // The second word of a compound keeps a lesser stress (Grovewatch as blackbird).
  private static lesser(sounds: string[]): string[] { return sounds.map(s => s.replace(/1$/, '2')); }
  // A word's syllables: each vowel one, the consonants between two given to the second as far as English begins a
  // syllable so; but a stressed short vowel keeps the first of them, as the ear hears it (lad-der, not la-dder).
  static syllables(word: string): Syllable[] | undefined {
    const sounds = this.of(word);
    if (!sounds) { return undefined; }
    const at = sounds.flatMap((s, i) => this.vowel(s) ? [i] : []), out: Syllable[] = [];
    let onset = sounds.slice(0, at[0] ?? sounds.length);
    at.forEach((i, k) => {
      const next = at[k + 1], between = sounds.slice(i + 1, next ?? sounds.length);
      const vowel = sounds[i]!.slice(0, -1), stress = Number(sounds[i]!.slice(-1));
      const keeps = next === undefined ? between.length : this.shut(between, stress > 0 && !this.long.has(vowel));
      out.push({ vowel, stress, onset, coda: between.slice(0, keeps) });
      onset = between.slice(keeps);
    });
    return out;
  }
  // How many of the consonants between two vowels stay with the first.
  private static shut(between: string[], held: boolean): number {
    let keeps = 0;
    while (keeps < between.length && !this.begins(between.slice(keeps))) { keeps++; }
    return held && keeps === 0 && between.length ? 1 : keeps;
  }
  private static begins(onset: string[]): boolean {
    return onset.length === 0 || (onset.length === 1 && onset[0] !== 'NG') || this.onsets.has(onset.join(' '));
  }
}

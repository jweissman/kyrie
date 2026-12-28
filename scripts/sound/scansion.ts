// A sentence as it is said: its syllables in order, which of them take a beat, and what the counting of them gives
// (Sounded). A word's own stress is a beat, but for the little words of one syllable that lean on their neighbours
// (the, of, and, was), which take none in a sentence said plainly. What the game's prose is heard against is in
// SoundCensus; here is only the reading of one sentence, the same for any English.
import { Phones, type Syllable } from './phones';

// beats: the syllables that take one. clashes: beats with no light syllable between them. open: beats on a syllable
// nothing shuts. heavy: beats shut by two consonants or more. long: beats on a vowel that rings. flat: the longest run
// of beats on one vowel. chimes: pairs of words within five of each other that end alike, by chance or by design
// (stand, lands). unknown: words the dictionary has no reading of, left out of every count.
export interface Sounded {
  words: number; unknown: number; one: number; syllables: number; beats: number; clashes: number; open: number;
  heavy: number; long: number; flat: number; consonants: number; hard: number; hiss: number; sonorant: number;
  chimes: [string, string][];
}
interface Said { word: string; at: number; syllables: Syllable[]; leans: boolean }
export class Scansion {
  // Words of one syllable that take no beat of their own.
  static readonly leaning = new Set(('a an the of to in on at by for from with and or but nor so as if than that this '
    + 'these those it its he him his she her they them their we us our you your i me my is are was were be been am do '
    + 'does did has have had not no will would shall should can could may might must there here then when where who '
    + 'whom which what while').split(' '));
  static words(sentence: string): string[] { return sentence.match(/[A-Za-z][A-Za-z'’-]*/g) ?? []; }
  static of(sentence: string): Sounded {
    const words = this.words(sentence), said: Said[] = [];
    words.forEach((word, at) => {
      const syllables = Phones.syllables(word);
      if (syllables) { said.push({ word, at, syllables, leans: this.leaning.has(word.toLowerCase()) }); }
    });
    const line = said.flatMap(w => w.syllables.map(s => ({ ...s, beat: s.stress === 1
      && !(w.leans && w.syllables.length === 1) })));
    const beats = line.flatMap((s, i) => s.beat ? [i] : []), on = beats.map(i => line[i]!);
    const sounds = said.flatMap(w => w.syllables.flatMap(s => [...s.onset, ...s.coda]));
    return { words: words.length, unknown: words.length - said.length,
      one: said.filter(w => w.syllables.length === 1).length, syllables: line.length, beats: beats.length,
      clashes: beats.filter((i, k) => k > 0 && i - beats[k - 1]! === 1).length,
      open: on.filter(s => !s.coda.length).length, heavy: on.filter(s => s.coda.length > 1).length,
      long: on.filter(s => Phones.long.has(s.vowel)).length, flat: this.run(on.map(s => s.vowel)),
      consonants: sounds.length, hard: this.count(sounds, Phones.hard), hiss: this.count(sounds, Phones.hiss),
      sonorant: this.count(sounds, Phones.sonorant), chimes: this.chimes(said) };
  }
  private static count(sounds: string[], of: ReadonlySet<string>): number {
    return sounds.filter(s => of.has(s)).length;
  }
  // The longest run of the same thing, one after another.
  private static run(of: string[]): number {
    let best = 0, now = 0;
    of.forEach((v, i) => { now = i && v === of[i - 1] ? now + 1 : 1; best = Math.max(best, now); });
    return best;
  }
  // What a word ends on, from its beat: the vowel and everything after it; and what the beat begins on.
  private static rime(w: Said): { rime: string[]; onset: string } | undefined {
    const from = w.syllables.findLastIndex(s => s.stress === 1);
    if (from < 0 || w.leans) { return undefined; }
    return { onset: w.syllables[from]!.onset.join(' '),
      rime: w.syllables.slice(from).flatMap((s, k) => [...k ? s.onset : [], s.vowel, ...s.coda]) };
  }
  // Two words chime where one's rime is the other's, or is it with an ending on (stand, lands).
  private static alike(a: string[], b: string[]): boolean {
    const [short, more] = a.length <= b.length ? [a, b] : [b, a], rest = more.slice(short.length);
    return short.length > 1 && short.every((s, i) => s === more[i]) && (!rest.length
      || (rest.length === 1 && ['Z', 'S', 'D', 'T'].includes(rest[0]!)));
  }
  // A word said again, or said with an ending on, is no chime (stop, stops): the beat must begin on another sound.
  private static chimes(said: Said[]): [string, string][] {
    const rimes = said.flatMap(w => { const r = this.rime(w); return r ? [{ w, ...r }] : []; });
    return rimes.flatMap((a, i) => rimes.slice(i + 1).filter(b => b.w.at - a.w.at <= 5
      && a.onset !== b.onset && this.alike(a.rime, b.rime))
      .map((b): [string, string] => [a.w.word, b.w.word]));
  }
}

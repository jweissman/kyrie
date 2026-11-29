import music from '../../../data/generation/tables/music.json';
import type { Mood } from '../../../src/presentation/moods';
import type { AySong, AyTrack } from './ay-tracker';

// The Spectrum's music, drawn, never recorded (the owner, 29 November: "let's see how far we can go with procgen music
// before bloating the startup any further!"; OR-2553): a piece from a seed and a mood, its every part drawn from the
// Deem tables of data/generation/tables/music.json by the mood (a mode and its tonic, four bars' chords, a bar of the
// bass, the tune's contour and its rhythm, who carries it, how fast), each draw keyed by the seed, the mood and what
// is drawn (never one stream: the same seed and mood always give the same piece). Eight bars: the bass's figure on each
// chord's root, the tune walking the contour along the scale, starting each bar on a note of its chord, and the third
// channel the choir holding the chord, or the horns' second voice a fifth above the first.
type Table = { groups: Record<string, string[]> };
export class AyComposer {
  static readonly bars = 8;
  private readonly scale: number[];
  private readonly tonic: number;
  constructor(readonly seed: string, readonly mood: Mood) {
    this.scale = this.draw('musicMode').split(' ').slice(1).map(Number);
    this.tonic = AyComposer.letters[this.draw('musicTonic')]!;
  }
  static compose(seed: string, mood: Mood): AySong { return new AyComposer(seed, mood).song(); }
  song(): AySong {
    const chords = this.draw('musicProgression').split(' ').map(Number), bass = AyComposer.rows(this.draw('musicBass'));
    const lead = this.draw('musicLead'), speed = Number(this.draw('musicSpeed'));
    const bars = Array.from({ length: AyComposer.bars }, (_, i) => chords[i % chords.length]!);
    const bassline = bars.flatMap(root => bass.map(t => t === 'R' ? this.note(root, 1) : t === '5' ? this.note(root + 4, 1)
      : t === '8' ? this.note(root + 7, 1) : t));
    const tune = this.tune(bars, lead === 'horn' ? 3 : 4);
    const third: AyTrack = lead === 'horn' ? { instrument: 'horn5', notes: tune }
      : { instrument: lead === 'choir' ? 'choir2' : 'choir', notes: bars.flatMap(root =>
        [this.note(root + 2, 3), ...Array<string>(15).fill('-')]).join(' ') };
    return { id: `${this.mood}:${this.seed}`, speed, tracks: [{ instrument: 'buzz', notes: bassline.join(' ') },
      { instrument: lead, notes: tune }, third] };
  }
  // A degree of the scale (0 the tonic, 7 the octave above) in an octave, by its name.
  note(degree: number, octave: number): string {
    const step = this.scale[((degree % 7) + 7) % 7]!;
    return AyComposer.name(this.tonic + 12 * (octave + 1) + step + 12 * Math.floor(degree / 7));
  }
  // The tune, bar by bar: two halves of rhythm, each note the contour's next step along the scale, the first of a bar
  // on its chord (its root, third or fifth, whichever is nearest), kept within an octave and a half of the root.
  private tune(bars: number[], octave: number): string {
    const rhythm = [...AyComposer.rows(this.draw('musicRhythm')), ...AyComposer.rows(this.draw('musicRhythm', 1))];
    const contour = this.draw('musicContour').split(' ').map(Number);
    let degree = bars[0]! + 2, step = 0;
    return bars.flatMap(root => rhythm.map((t, i) => {
      if (t !== 'x') { return t; }
      if (i === 0) { degree = AyComposer.nearest([root, root + 2, root + 4], degree); }
      else { degree += contour[step++ % contour.length]!; }
      degree = Math.max(root - 2, Math.min(root + 9, degree));
      return this.note(degree, octave);
    })).join(' ');
  }
  // A table's row-a-letter pattern as the tracker's rows: ~ held is the tracker's -.
  static rows(pattern: string): string[] { return [...pattern].map(c => c === '~' ? '-' : c); }
  static nearest(of: number[], to: number): number {
    return of.reduce((a, b) => Math.abs(b - to) < Math.abs(a - to) ? b : a);
  }
  draw(table: string, nth = 0): string { return AyComposer.draw(this.seed, this.mood, table, nth); }
  // A draw from a table's group for the mood, keyed by the seed, the mood, the table and which draw it is.
  static draw(seed: string, mood: Mood, table: string, nth = 0): string {
    const group = (music as unknown as Record<string, Table>)[table]!.groups[mood]!;
    return group[AyComposer.hash(`${seed}:${mood}:${table}:${nth}`) % group.length]!;
  }
  // FNV-1a, 32 bits.
  static hash(text: string): number {
    let h = 0x811c9dc5;
    for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193); }
    return h >>> 0;
  }
  static readonly letters: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  static readonly names = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  // A note's name from its MIDI number (A4 69).
  static name(midi: number): string { return `${AyComposer.names[midi % 12]}${Math.floor(midi / 12) - 1}`; }
}

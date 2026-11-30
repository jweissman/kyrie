import music from '../../../data/generation/tables/music.json';
import type { Mood } from '../../../src/presentation/moods';
import type { AySong, AyTrack } from './ay-tracker';

// The Spectrum's music, drawn, never recorded (the owner, 29 November: "let's see how far we can go with procgen music
// before bloating the startup any further!"; OR-2553): a piece from a seed and a mood, its every part drawn from the
// Deem tables of data/generation/tables/music.json by the mood (a mode and its tonic, four bars' chords, a bar of the
// bass, the tune's contour and its rhythm, who carries it, how fast), each draw keyed by the seed, the mood and what
// is drawn (never one stream: the same seed and mood always give the same piece). Eight bars: the bass's figure on each
// chord's root, the tune walking the contour along the scale, starting each bar on a note of its chord, and the third
// channel the choir holding the chord, or the horns' second voice a fifth above the first. Soft, sombre and lilting
// (the owner, 29 November: "a bit harsh and painful -- I wonder if it could be softer, more sombre -- lilting"): minor
// modes and slow tempos, most moods in triple time (a bar of twelve rows), the tune breathing in two-bar phrases and
// never above E5, the bass a round soft square (the buzz a fight's alone). In a form, not a loop (the owner, 30
// November: "deathly dull when looped forever"; "simple but beautiful melodic cells (strings/woodwinds on uarp over
// flat chords and sound bed)"): A, the tune again on another contour (A'), B, the lead rising through each bar's chord
// as an arpeggio over the same bed, and A again, eight bars each.
type Table = { groups: Record<string, string[]> };
export class AyComposer {
  static readonly bars = 8;
  // The sections, in order: the tune by a contour's draw, or the arpeggio.
  static readonly form: readonly (number | 'arp')[] = [0, 1, 'arp', 0];
  private readonly scale: number[];
  private readonly tonic: number;
  constructor(readonly seed: string, readonly mood: Mood) {
    this.scale = this.draw('musicMode').split(' ').slice(1).map(Number);
    this.tonic = AyComposer.letters[this.draw('musicTonic')]!;
  }
  static compose(seed: string, mood: Mood): AySong { return new AyComposer(seed, mood).song(); }
  song(): AySong {
    const chords = this.draw('musicProgression').split(' ').map(Number), bass = AyComposer.rows(this.draw('musicBass'));
    const lead = this.draw('musicLead'), speed = Number(this.draw('musicSpeed')), voice = this.draw('musicBassVoice');
    const [low, high] = this.draw('musicOctave').split(' ').map(Number) as [number, number];
    const bars = Array.from({ length: AyComposer.bars * AyComposer.form.length }, (_, i) => chords[i % chords.length]!);
    const bassline = bars.flatMap(root => bass.map(t => t === 'R' ? this.note(root, low) : t === '5'
      ? this.note(root + 4, low) : t === '8' ? this.note(root + 7, low) : t));
    const octave = lead === 'horn' ? high - 1 : high, section = bars.slice(0, AyComposer.bars);
    const tune = AyComposer.form.map(f => f === 'arp' ? this.arp(section, octave) : this.tune(section, octave, f))
      .join(' ');
    return { id: `${this.mood}:${this.seed}`, speed, tracks: [{ instrument: voice, notes: bassline.join(' ') },
      { instrument: lead, notes: tune }, this.third({ bars, bass, lead, tune })] };
  }
  // The third channel, by its table (musicThird): the choir holding each bar's chord (its second voice where the choir
  // leads); the horns' second voice a fifth above the first; a bell tolling each bar's root and left to ring (the
  // shrine's); a drum, a soft low thump on the chord's root wherever the bass strikes its root or octave (a band
  // mustered; a tone, not the noise, which is the weather's alone); or nothing. Each bar as long as the bass's.
  private third(at: { bars: number[]; bass: string[]; lead: string; tune: string }): AyTrack {
    const how = this.draw('musicThird'), long = at.bass.length;
    if (how === 'bell') { return { instrument: 'bell', notes: AyComposer.held(at.bars, long, root => this.note(root, 4)) }; }
    if (how === 'drum') {
      return { instrument: 'drum', notes: at.bars.flatMap(root => at.bass.map(t => /[R8]/.test(t) ? this.note(root, 3)
        : '.')).join(' ') };
    }
    if (how === 'none') { return { instrument: 'choir', notes: at.bars.flatMap(() => Array<string>(long).fill('.')).join(' ') }; }
    if (how === 'auto' && at.lead === 'horn') { return { instrument: 'horn5', notes: at.tune }; }
    return { instrument: at.lead === 'choir' ? 'choir2' : 'choir', notes: AyComposer.held(at.bars, long, root => this.note(root + 2, 3)) };
  }
  // A note at each bar's start, held through the bar.
  static held(bars: number[], long: number, first: (root: number) => string): string {
    return bars.flatMap(root => [first(root), ...Array<string>(long - 1).fill('-')]).join(' ');
  }
  // The highest note a tune may sound (E5): the middle and low registers preferred, nothing shrill.
  static readonly highest = 76;
  // A mood's level, from its table (musicLevel: a share of the worklet's gain; 1 where it names none).
  static level(mood: Mood): number {
    const table = (music as unknown as Record<string, Table | undefined>).musicLevel;
    return Number(table?.groups[mood]?.[0] ?? 1);
  }
  // A degree of the scale (0 the tonic, 7 the octave above) in an octave, by its name.
  note(degree: number, octave: number): string {
    const step = this.scale[((degree % 7) + 7) % 7]!;
    return AyComposer.name(this.tonic + 12 * (octave + 1) + step + 12 * Math.floor(degree / 7));
  }
  // The tune, bar by bar: two halves of rhythm, each note the contour's next step along the scale, the first of a bar
  // on its chord (its root, third or fifth, whichever is nearest), kept within an octave and a half of the root and
  // never above E5 (an octave down where it would be); every second bar's last quarter a rest, so that the tune
  // breathes in phrases of two bars.
  private tune(bars: number[], octave: number, nth = 0): string {
    const rhythm = this.rhythm(), breath = rhythm.length - rhythm.length / 4;
    const contour = this.draw('musicContour', nth).split(' ').map(Number);
    let degree = bars[0]! + 2, step = 0;
    return bars.flatMap((root, b) => rhythm.map((t, i) => {
      if (b % 2 === 1 && i >= breath) { return i === breath ? '.' : '-'; }
      if (t !== 'x') { return t; }
      if (i === 0) { degree = AyComposer.nearest([root, root + 2, root + 4], degree); }
      else { degree += contour[step++ % contour.length]!; }
      degree = Math.max(root - 2, Math.min(root + 9, degree));
      const sung = this.note(degree, octave), midi = AyComposer.midi(sung);
      return midi > AyComposer.highest ? AyComposer.name(midi - 12) : sung;
    })).join(' ');
  }
  private rhythm(): string[] {
    return [...AyComposer.rows(this.draw('musicRhythm')), ...AyComposer.rows(this.draw('musicRhythm', 1))];
  }
  // The arpeggio, bar by bar: the tune's rhythm, each struck note the next of the chord rising (its root, third, fifth
  // and octave), from the bar's root again; the same breath every second bar.
  private arp(bars: number[], octave: number): string {
    const rhythm = this.rhythm(), breath = rhythm.length - rhythm.length / 4, up = [0, 2, 4, 7];
    return bars.flatMap((root, b) => {
      let n = 0;
      return rhythm.map((t, i) => {
        if (b % 2 === 1 && i >= breath) { return i === breath ? '.' : '-'; }
        if (t !== 'x') { return t; }
        const sung = this.note(root + up[n++ % up.length]!, octave), midi = AyComposer.midi(sung);
        return midi > AyComposer.highest ? AyComposer.name(midi - 12) : sung;
      });
    }).join(' ');
  }
  // A note token's MIDI number (A4 69).
  static midi(token: string): number {
    const m = /^([A-G]#?)(-?\d)$/.exec(token)!;
    return AyComposer.names.indexOf(m[1]!) + (Number(m[2]) + 1) * 12;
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

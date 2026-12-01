import type { Mood } from '../../../src/presentation/moods';
import type { AySong, AyTrack } from './ay-tracker';
import { AyComposer } from './ay-composer';

// The places' music, made not miserable (the owner, 30 November, night: "mostly 'no music' ... a slow ambient
// composition, a few plucks, important lines triggered by scenes ... softened instruments with a little verb and haze";
// "lofty/loose/sly/clever"): sparse plucked cells over a held bed, and long silences. Drawn as the rest is
// (AyComposer's tables by the mood, each draw keyed by the seed, the mood and what is drawn), in phrases of eight bars:
// - the bed: a soft haze on the chord's fifth, a held swell that changes every two bars, under the phrases that have
//   cells and gone in the rest, so that half the piece is silence and the place's own sound (AyFoley) is left (the
//   murderboard: the haze held throughout left a twentieth of the time quiet, and was a drone; held around each cell
//   alone, it swelled and fell every few bars; held a phrase and let go for the next, it breathes);
// - the cells: in half the phrases, a few plucks up the bar's chord (root, third, fifth, octave) and, four bars on, the
//   answer: down from the octave, or up and left open on the third or the fifth, never resolved twice alike;
// - the ground: a low soft root under a phrase that has cells, held four bars.
// Eight phrases, a couple of minutes, before it comes round; a phrase's end is where one piece gives way to another
// (AyDesk). A scene may ask one line of its own over the bed (AyCells.line): an arrival, a find, a fight won.
// A fight, its release, a band mustered and the pages before play keep the composer's own (the owner liked the
// fight's).
export type Line = 'arrival' | 'find' | 'won';
export class AyCells {
  static readonly bar = 12;
  static readonly phrase = 8;
  // Which phrases have cells and their bed (the rest silent).
  static readonly sung = [true, false, true, true, false, true, false, false];
  static readonly moods: ReadonlySet<Mood> = new Set<Mood>(['inn', 'hearth', 'shrine', 'hall', 'deep1', 'deep2', 'deep3',
    'town', 'woods', 'marsh', 'hold', 'wild', 'rest']);
  static readonly lines: readonly Line[] = ['arrival', 'find', 'won'];
  // How much louder a place's sparse piece sits than its mood's level (musicLevel, set for the dense pieces): its
  // plucks heard plainly over the silence, its loudest second still some decibels under the listening level.
  static readonly gain = 1.6;
  static sparse(mood: Mood): boolean { return AyCells.moods.has(mood); }
  private readonly at: AyComposer;
  constructor(readonly seed: string, readonly mood: Mood) { this.at = new AyComposer(seed, mood); }
  static compose(seed: string, mood: Mood): AySong { return new AyCells(seed, mood).song(); }
  song(): AySong {
    const chords = this.at.draw('musicProgression').split(' ').map(Number), speed = Number(this.at.draw('musicSpeed'));
    const ground: string[] = [], cells: string[] = [], bed: string[] = [], held = AyCells.held, bar = AyCells.bar;
    for (let p = 0; p < AyCells.sung.length; p++) {
      const first = p * AyCells.phrase, sung = AyCells.sung[p]!, root = AyCells.chord(chords, first);
      ground.push(...sung ? [this.at.note(root, 2), ...held(4 * bar - 1), '.', ...held(4 * bar - 1)]
        : ['.', ...held(AyCells.phrase * bar - 1)]);
      for (let b = 0; b < AyCells.phrase; b++) {
        const chord = AyCells.chord(chords, first + b);
        bed.push(...!sung ? ['.', ...held(bar - 1)] : b % 2 ? held(bar) : [this.at.note(chord + 4, 3), ...held(bar - 1)]);
        cells.push(...sung && (b === 1 || b === 5) ? this.cell(chord, { p, answer: b === 5 }) : ['.', ...held(bar - 1)]);
      }
    }
    return { id: `${this.mood}:${this.seed}:cells`, speed, phrase: AyCells.phrase * AyCells.bar, tracks: [
      { instrument: 'low', notes: ground.join(' ') }, { instrument: 'pluck', notes: cells.join(' ') },
      { instrument: 'haze', notes: bed.join(' ') }] };
  }
  // Rows held; and a bar's chord (each held two bars).
  static held(n: number): string[] { return Array<string>(n).fill('-'); }
  static chord(chords: readonly number[], bar: number): number { return chords[Math.floor(bar / 2) % chords.length]!; }
  // A bar's cell: three to five plucks an eighth apart, up the chord; the answer down from its octave, or up and left
  // open; the rest of the bar let ring.
  private cell(root: number, at: { p: number; answer: boolean }): string[] {
    const h = AyComposer.hash(`${this.seed}:${this.mood}:cell:${at.p}:${at.answer ? 1 : 0}`);
    const up = [0, 2, 4, 7], n = 3 + (h % 3);
    const open = [[7, 4, 2], [7, 4, 0], [0, 2, 4], [0, 4, 2], [2, 4, 7, 9]][(h >>> 3) % 5]!;
    const steps = at.answer ? open : up.slice(0, Math.min(n, up.length)).concat(n > 4 ? [9] : []);
    const out: string[] = [];
    for (let r = 0; r < AyCells.bar; r++) {
      const k = r / 3;
      out.push(r % 3 === 0 && k < steps.length ? this.high(root + steps[k]!) : '-');
    }
    return out;
  }
  // A degree in the cells' octave, never above the tune's highest (an octave down where it would be).
  private high(degree: number): string {
    const sung = this.at.note(degree, 4), midi = AyComposer.midi(sung);
    return midi > AyComposer.highest ? AyComposer.name(midi - 12) : sung;
  }
  // A scene's own line, once, over the bed (in the mood's key): an arrival up the chord and held on its fifth; a find
  // a rising fourth and its octave; a fight won up the scale to the octave, held.
  static line(kind: Line, seed: string, mood: Mood): AySong {
    const c = new AyCells(seed, mood), speed = Math.max(6, Number(c.at.draw('musicSpeed')) - 2);
    const steps = { arrival: [0, 2, 4, 7, 4], find: [4, 7, 7], won: [0, 1, 2, 4, 7] }[kind];
    const notes = steps.flatMap((d, i) => [c.high(d), ...Array<string>(i === steps.length - 1 ? 8 : 2).fill('-')]);
    const held = [c.at.note(4, 3), ...Array<string>(notes.length - 1).fill('-')];
    const quiet = Array<string>(notes.length).fill('.');
    return { id: `${kind}:${mood}:${seed}`, speed, tracks: [{ instrument: 'low', notes: quiet.join(' ') },
      { instrument: 'pluck', notes: notes.join(' ') }, { instrument: 'haze', notes: held.join(' ') }] };
  }
  // The tracks of a song, for a census: how many notes each strikes.
  static struck(track: AyTrack): number { return track.notes.split(' ').filter(t => /^[A-G]/.test(t)).length; }
}

import { Sentences } from './sentences';

// Westernesse, the serial (DR-392, DR-393): a played life staged a moment at a time, the engine's to say and every
// client's to draw. Its cues are the script (scripts/teleplay.ts writes them, from a run); a moment is what stands on
// the stage as one of them is heard: the place, whoever stands in it and who of them is speaking, and the words.
export interface Cue { kind: 'card' | 'scene' | 'line' | 'narration' | 'choice' | 'aside'; text?: string;
  speaker?: string; face?: string; cut?: string; painting?: string; act?: true;
  // Where whoever speaks has their face, across and down their picture as it was painted, in hundredths.
  at?: [number, number] }
export interface Episode { id: string; title: string; cues: Cue[] }
export type Side = 'left' | 'right';
// Someone on the stage: their picture and where their face is in it; whole, an old master's, which cannot be cut out
// and is held by the face; silent while another is heard.
export interface Figure { who: string; src: string; at: [number, number]; whole?: true; silent?: true }
// card: a title in place of words (the episode's, a day's, the end). side: whose the words are, by where they stand.
// ms: how long the words are left to be read, where no voice says them.
export interface Moment { painting?: string; where?: string; card?: string; left?: Figure; right?: Figure; side?: Side;
  words?: { kind: 'said' | 'told' | 'aside'; text: string; who?: string }; ms: number }
export interface Serial { id: string; show: string; title: string; moments: Moment[] }

export class SerialStage {
  static readonly show = 'Westernesse';
  private painting?: string;
  private where?: string;
  private seats: Partial<Record<Side, Figure>> = {};
  private readonly spoke = { left: 0, right: 0 };
  private turn = 0;
  private told = 0;
  static of(episode: Episode): Serial {
    const stage = new SerialStage(), first = episode.cues.find(c => c.painting)?.painting;
    const under = first ? { painting: first } : {};
    const moments = episode.cues.flatMap(c => stage.heard(c)), last = moments.at(-1)?.painting ?? first;
    return { id: episode.id, show: this.show, title: episode.title, moments: [
      { ...under, card: episode.title, ms: this.reading(episode.title) + 1200 }, ...moments,
      { ...last ? { painting: last } : {}, card: 'The end', ms: 0 }] };
  }
  // How long a reader is left with so many words.
  static reading(text: string): number { return 900 + text.split(/\s+/).length * 330; }
  // What is heard at once: two sentences at most (DR-407), the next two after them, each moment the stage as it stood.
  // A speech told among them that the cut falls in is closed there and opened again.
  static readonly most = 2;
  static heardAt(text: string): string[] {
    const all = Sentences.split(text), out: string[] = [];
    for (let i = 0, open = false; i < all.length; i += this.most) {
      const part = `${open ? '‘' : ''}${all.slice(i, i + this.most).join(' ')}`;
      open = this.quoting(part);
      out.push(open ? `${part}’` : part);
    }
    return out;
  }
  // Whether a speech is still open at its end: more marks opened than closed (a mark after a letter and before one, the
  // carter’s, closes nothing).
  private static quoting(text: string): boolean {
    return (text.match(/‘/g) ?? []).length > (text.match(/[.,?!…—;:]’/g) ?? []).length;
  }
  // What one cue comes to: a scene or a place's name sets the stage for the moment after it and is none of its own.
  private heard(cue: Cue): Moment[] {
    const text = cue.text ?? '';
    if (cue.kind === 'scene') { this.painting = cue.painting; return []; }
    if (cue.kind === 'card') {
      this.seats = {};
      if (cue.act) { this.where = undefined; return [this.moment({ card: text, ms: 2200 })]; }
      this.where = text; return [];
    }
    if (cue.kind === 'line') { return this.line(cue, text); }
    if (cue.kind === 'choice') { return this.words({ kind: 'aside', text }); }
    // What is told while someone stands there is told of them: they stay for it, in less light; the next telling is of
    // the place, and they have gone.
    if (this.told++) { this.seats = {}; }
    return this.words({ kind: cue.kind === 'aside' ? 'aside' : 'told', text });
  }
  private line(cue: Cue, text: string): Moment[] {
    const who = cue.speaker ?? '', src = cue.cut ?? cue.face;
    this.told = 0;
    return this.words({ kind: 'said', text, who }, src ? this.stand(who, src, cue) : undefined);
  }
  // A speaker keeps the side they took for the scene; a third takes the place of whoever spoke longer ago.
  private stand(who: string, src: string, cue: Cue): Side {
    const { left, right } = this.seats, side = left?.who === who ? 'left' : right?.who === who ? 'right'
      : !left ? 'left' : !right ? 'right' : this.spoke.left < this.spoke.right ? 'left' : 'right';
    this.seats = { ...this.seats, [side]: { who, src, at: cue.at ?? [50, 28], ...cue.cut ? {} : { whole: true } } };
    this.spoke[side] = ++this.turn;
    return side;
  }
  private words(words: NonNullable<Moment['words']>, side?: Side): Moment[] {
    return SerialStage.heardAt(words.text).map(text =>
      this.moment({ words: { ...words, text }, ms: SerialStage.reading(text), ...side ? { side } : {} }, side));
  }
  private moment(of: Moment, speaking?: Side): Moment {
    return { ...this.painting ? { painting: this.painting } : {}, ...this.where ? { where: this.where } : {}, ...of,
      ...this.seated('left', speaking), ...this.seated('right', speaking) };
  }
  // Whoever is silent stands by in less light, cut out; an old master's sitter so lit was a dark head afloat, and is
  // seen only while they speak (OR-11199).
  private seated(side: Side, speaking?: Side): Pick<Moment, Side> {
    const at = this.seats[side];
    return !at || (speaking !== side && at.whole) ? {} : { [side]: speaking === side ? at : { ...at, silent: true } };
  }
}

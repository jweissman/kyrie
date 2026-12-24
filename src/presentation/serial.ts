// Westernesse, the serial (DR-392, DR-393): a played life staged a moment at a time, the engine's to say and every
// client's to draw. Its cues are the script (scripts/teleplay.ts writes them, from a run); a moment is what stands on
// the stage as one of them is heard: the place, whoever stands in it and who of them is speaking, and the words.
export interface Cue { kind: 'card' | 'scene' | 'line' | 'narration' | 'choice' | 'aside'; text?: string;
  speaker?: string; face?: string; cut?: string; painting?: string; act?: true;
  // Where an old master's sitter has their face, across and down their picture, in hundredths.
  at?: [number, number] }
export interface Episode { id: string; title: string; cues: Cue[] }
export type Side = 'left' | 'right';
// Someone on the stage: their picture (cut out where they were painted to be, else an old master's whole, held by the
// face), and silent while another is heard.
export interface Figure { who: string; src: string; whole?: [number, number]; silent?: true }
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
    const moments = episode.cues.flatMap(c => stage.heard(c) ?? []), last = moments.at(-1)?.painting ?? first;
    return { id: episode.id, show: this.show, title: episode.title, moments: [
      { ...under, card: episode.title, ms: this.reading(episode.title) + 1200 }, ...moments,
      { ...last ? { painting: last } : {}, card: 'The end', ms: 0 }] };
  }
  // How long a reader is left with so many words.
  static reading(text: string): number { return 900 + text.split(/\s+/).length * 330; }
  // What one cue comes to: a scene or a place's name sets the stage for the moment after it and is none of its own.
  private heard(cue: Cue): Moment | undefined {
    const text = cue.text ?? '';
    if (cue.kind === 'scene') { this.painting = cue.painting; return undefined; }
    if (cue.kind === 'card') {
      this.seats = {};
      if (cue.act) { this.where = undefined; return this.moment({ card: text, ms: 2200 }); }
      this.where = text; return undefined;
    }
    if (cue.kind === 'line') { return this.line(cue, text); }
    if (cue.kind === 'choice') { return this.words({ kind: 'aside', text, who: 'You' }); }
    // What is told while someone stands there is told of them: they stay for it, in less light; the next telling is of
    // the place, and they have gone.
    if (this.told++) { this.seats = {}; }
    return this.words({ kind: cue.kind === 'aside' ? 'aside' : 'told', text });
  }
  private line(cue: Cue, text: string): Moment {
    const who = cue.speaker ?? '', src = cue.cut ?? cue.face;
    this.told = 0;
    return this.words({ kind: 'said', text, who }, src ? this.stand(who, src, cue) : undefined);
  }
  // A speaker keeps the side they took for the scene; a third takes the place of whoever spoke longer ago.
  private stand(who: string, src: string, cue: Cue): Side {
    const { left, right } = this.seats, side = left?.who === who ? 'left' : right?.who === who ? 'right'
      : !left ? 'left' : !right ? 'right' : this.spoke.left < this.spoke.right ? 'left' : 'right';
    const whole = cue.cut ? {} : { whole: cue.at ?? [50, 28] as [number, number] };
    this.seats = { ...this.seats, [side]: { who, src, ...whole } };
    this.spoke[side] = ++this.turn;
    return side;
  }
  private words(words: NonNullable<Moment['words']>, side?: Side): Moment {
    return this.moment({ words, ms: SerialStage.reading(words.text), ...side ? { side } : {} }, side);
  }
  private moment(of: Moment, speaking?: Side): Moment {
    return { ...this.painting ? { painting: this.painting } : {}, ...this.where ? { where: this.where } : {}, ...of,
      ...this.seated('left', speaking), ...this.seated('right', speaking) };
  }
  private seated(side: Side, speaking?: Side): Pick<Moment, Side> {
    const at = this.seats[side];
    return at ? { [side]: speaking === side ? at : { ...at, silent: true } } : {};
  }
}

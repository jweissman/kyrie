// Westernesse Radio (OR-7724): a teleplay's dialogue or dramatic script read as a cue list, each cue a voice and
// its words, then joined into one track of 16-bit mono PCM. Nothing is written here that the script did not hold.

export type Narration = 'full' | 'brief' | 'none';
export interface Cue { line: number; speaker: string; text: string; narrator: boolean }
export type Item = Cue | { line: number; pause: 'scene' | 'act' | 'beat' };
export interface Voice { id: string; gain: number }
export interface Placed { line: number; speaker: string; voice: string; text: string; start: number; end: number }
export interface Synth { speak(text: string, voice: Voice): Promise<Int16Array> }

const NARRATOR = 'NARRATOR';
const QUOTED = /‘([^’]+)’/g;

export class RadioScript {
  static parse(text: string, narration: Narration = 'brief'): Item[] {
    return text.split('\n').flatMap((raw, i) => RadioScript.item(raw.trim(), i + 1, narration));
  }

  private static item(s: string, line: number, narration: Narration): Item[] {
    if (s.startsWith('==')) {return [{ line, pause: 'act' }];}
    if (s.startsWith('--')) {return [{ line, pause: 'scene' }];}
    if (s.startsWith('[chooses:') || s.startsWith('[EDITOR')) {return [{ line, pause: 'beat' }];}
    if (s.startsWith('[')) {return RadioScript.told(s.slice(1, -1), line, narration);}
    const m = /^([A-Z][A-Z' .-]*?)\. (.+)$/.exec(s);
    const [, speaker, words] = m ?? [];
    if (!speaker || !words) {return [];}
    return speaker === NARRATOR ? RadioScript.told(words, line, narration)
      : [{ line, speaker, text: words, narrator: false }];
  }

  // Narration: what a voice says in it (‘…’) goes to an unnamed VOICE; the telling keeps its first sentence when
  // brief, so that the necessary event is heard and the explanation is not.
  private static told(s: string, line: number, narration: Narration): Cue[] {
    const voices = [...s.matchAll(QUOTED)].map((q) => ({ line, speaker: 'VOICE', text: q[1] ?? '', narrator: false }));
    const telling = s.replace(QUOTED, ' ').replace(/\s+/g, ' ').trim();
    const kept = narration === 'full' ? telling : narration === 'brief' ? RadioScript.first(telling) : '';
    return [...(kept ? [{ line, speaker: NARRATOR, text: kept, narrator: true }] : []), ...voices];
  }

  private static first(s: string): string {
    const m = /^.+?[.!?](?=\s|$)/.exec(s);
    return (m ? m[0] : s).trim();
  }
}

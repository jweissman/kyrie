// The teachers of the company's facts, read from the source with no compiler: every place a fact is taught
// (`Assert knows(actor, X)` or `knows(party, X)` in Kyr, `teaches X` on an observation, a rule or an event, `(learn
// X)` in a scene script), by the statement that teaches it:
// - a person: asked of somebody (a Topic), an act somebody answers (an Action with a Speaker), or, in a scene script,
//   a learning that follows somebody's line since the choice was made;
// - words in the telling: an act, a rule or an observation with no speaker declared whose told words hold a speech
//   between marks, so somebody says something as it is learned, though the source cannot say it is the fact;
// - the narrator: an observation, a rule, an event or an act with no words said in it; a scene's learning with no
//   line said before it;
// - a document (a Kind `teaching` a fact, read) and the start (Initially), counted apart.
// A teaching site is counted, not a fact: one fact taught in three places is three. scripts/census/exposition.ts
// prints it.
import { readFileSync } from 'node:fs';
import { type Beat, SceneModules, SceneScript } from 'kyr-lang';
import { SpeechTurns } from '../../src/presentation/speech-turns';
import { Typography } from '../../src/presentation/typography';
import { KyrStrings, type KyrRead, type KyrTaught } from './kyr-strings';

export type Teacher = 'person' | 'words' | 'narrator' | 'document' | 'start';
export interface TaughtSite { file: string; line: number; fact: string; by: Teacher; how: string }
export interface TaughtRead { sites: number; by: Record<Teacher, number>; how: Record<string, number>;
  personShare: number; wordsShare: number; narratorShare: number }

export class Taught {
  private static readonly told = /^(Says|Result|Otherwise|Observe|Rule|Event|says|again|then|otherwise)$/;

  static quoted(text: string): boolean {
    return SpeechTurns.spans(Typography.curl(text)).some(s => s.quoted);
  }

  // Whether the statement that teaches (its own line, or its block where it has one) says words between marks.
  private static worded(t: KyrTaught, read: KyrRead): boolean {
    const own = t.block && t.block.head !== 'Module' ? t.block : undefined;
    return read.strings.some(s => this.told.test(s.keyword) && (s.line === t.line || (!!own && s.block === own))
      && this.quoted(s.text));
  }

  private static kyrSite(t: KyrTaught, read: KyrRead): TaughtSite {
    const head = t.block?.head ?? t.keyword, at = { file: '', line: t.line, fact: t.fact };
    if (t.how === 'initially') { return { ...at, by: 'start', how: 'Initially' }; }
    if (t.keyword === 'Kind') { return { ...at, by: 'document', how: 'a document read (Kind … teaching)' }; }
    if (head === 'Topic') { return { ...at, by: 'person', how: 'asked of a person (Topic)' }; }
    if (t.block?.speaker) { return { ...at, by: 'person', how: 'an act a person answers (Action with Speaker)' }; }
    const kind = t.how === 'teaches' && t.keyword === 'Observe' ? 'an observation'
      : head === 'Action' ? 'an act with no Speaker' : head === 'Rule' || head === 'Event' || t.keyword === 'Rule'
        || t.keyword === 'Event' ? 'a rule or an event' : 'another statement';
    return this.worded(t, read) ? { ...at, by: 'words', how: `${kind}, words said in its telling` }
      : { ...at, by: 'narrator', how: `${kind}, narrated` };
  }

  static kyr(file: string): TaughtSite[] {
    const read = KyrStrings.read(file);
    return read.taught.map(t => ({ ...this.kyrSite(t, read), file }));
  }

  private static learned(beat: Beat): string[] {
    const acts = 'acts' in beat ? beat.acts : [];
    return acts.flatMap(a => /^learn\s+([\w-]+)/.exec(a.text)?.[1]
      ?? /Assert\s+knows\(\s*(?:actor|party|you)\s*,\s*([\w-]+)/.exec(a.text)?.[1] ?? []);
  }

  // A scene script's learnings: each after somebody's line since the choice it follows, or after narration alone.
  static scene(file: string): TaughtSite[] {
    const out: TaughtSite[] = [];
    for (const page of SceneScript.read(readFileSync(file, 'utf8'), file).pages) {
      let spoken = false;
      for (const beat of page.beats) {
        if (beat.kind === 'choice' || beat.kind === 'option' || beat.kind === 'slug') { spoken = false; }
        spoken ||= beat.kind === 'speech' || (beat.kind === 'narration' && this.quoted(beat.text))
          || (beat.kind === 'choice' && this.quoted(beat.told));
        for (const fact of this.learned(beat)) {
          out.push({ file, line: beat.line, fact, by: spoken ? 'person' : 'narrator',
            how: spoken ? 'a scene’s learning after somebody’s line' : 'a scene’s learning, narrated' });
        }
      }
    }
    return out;
  }

  static sites(files: string[]): TaughtSite[] {
    return files.flatMap(f => SceneModules.is(f) ? this.scene(f) : /\.kyrt?$/.test(f) ? this.kyr(f) : []);
  }

  static read(sites: TaughtSite[]): TaughtRead {
    const by: Record<Teacher, number> = { person: 0, words: 0, narrator: 0, document: 0, start: 0 };
    const how: Record<string, number> = {};
    for (const s of sites) { by[s.by]++; how[s.how] = (how[s.how] ?? 0) + 1; }
    const play = Math.max(1, by.person + by.words + by.narrator);
    return { sites: sites.length, by, how, personShare: by.person / play, wordsShare: by.words / play,
      narratorShare: by.narrator / play };
  }
}

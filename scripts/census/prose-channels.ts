// Every authored sentence of the corpus by the channel that carries it to the player: narration (the narrator's own
// words on the scene page), speech (the words between marks, somebody's), or a note (the Book's words: a Discovery, a
// fact, an objective, an act's description). The corpus is SpeechCorpus.files (the Kyr, the templates, the scene
// scripts and personas, the tables), less the adventures' specs, which are plays and never told. A Kyr string is
// placed by the keyword that introduces it (KyrStrings); a label or a name (a Topic's, a Place's) is no prose and is
// passed over, as is any string that is not a sentence (under four words, or with no stop at its end). A narrated
// run of under four words between two speeches ("says Corvin.") is a speech tag and is passed over too.
// scripts/census/exposition.ts reads these.
import { readFileSync } from 'node:fs';
import { SceneModules, SceneProse, SceneScript } from 'kyr-lang';
import { SpeechCorpus } from '../../src/cli/speech-corpus';
import { Sentences } from '../../src/presentation/sentences';
import { SpeechTurns } from '../../src/presentation/speech-turns';
import { Typography } from '../../src/presentation/typography';
import { KyrStrings } from './kyr-strings';

export type Channel = 'narration' | 'speech' | 'note';
// after: told once the play is over (an Ending's words), where nobody is left to say it.
export interface Carried { file: string; line: number; channel: Channel; text: string; words: number; keyword: string;
  after?: true }
interface Told { file: string; line: number; keyword: string; text: string }
export interface Part { channel: Channel; text: string }

export class ProseChannels {
  static readonly firstHour = SpeechCorpus.firstHour;
  // The Book's words: told knowledge by construction, counted apart from the scene's narration.
  static readonly noted = new Set(['Discovery', 'Entity', 'Objective', 'Description', 'Grave', 'Promise', 'Left']);
  // Labels and names: the name of a row or a thing, never a sentence told.
  static readonly labels = new Set(['Action', 'Topic', 'Play', 'Expect', 'Spec', 'That', 'Change', 'Module', 'Place',
    'Role', 'Person', 'Item', 'Thing', 'Species', 'Hazard', 'Kind', 'Core', 'Stage', 'Turn', 'Situation', 'Source',
    'Pursuit', 'Incident', 'Inference', 'Company', 'Milestone', 'Known', 'Seen']);

  private static readonly endings = /^(Ending|ENDING)$/;
  // A file of the fates told when the accounts are made is an ending's too.
  private static readonly epilogues = /\/(endings?|after|aftermath|epilogue|fates|verdict)\.\w+$/;

  static files(firstHour = false): string[] {
    return SpeechCorpus.files(firstHour).filter(f => !f.includes('/specs/'));
  }

  static words(text: string): number { return text.split(/\s+/).filter(w => /\p{L}/u.test(w)).length; }

  // A string as the page would say it, near enough to read: a hole is a name ({Actor}, {town}), a verb that agrees
  // is its second form ([say|says]), a stress mark is dropped.
  static plain(text: string): string {
    return text.replace(/\{(?:\{\w+\}|[!?])*(\w?)(?:\{\w+\}|[\w.])*\}/g, (_, c: string) => /[A-Z]/.test(c) ? 'Nemo' : 'nemo')
      .replace(/\[[^\]|]*\|([^\]|]*)\]/g, '$1').replace(/\*/g, '').replace(/\(beat\)\s*/g, '').replace(/\s+/g, ' ')
      .trim();
  }

  static curled(text: string): string { return Typography.curl(this.plain(text)); }
  // The sentences of words that are all somebody's (a scene script's speech beat).
  static sentences(text: string): string[] { return Sentences.split(this.curled(text)); }

  static sentence(text: string): boolean {
    const t = text.trim();
    return this.words(t) >= 4 && /[a-z]/.test(t) && /[.!?…][’'"”)]*$/.test(t);
  }

  // A told string parted by its marks: the words said, sentence by sentence, and the narration round them. A
  // sentence said in two halves round its tag ("'Because,' says Orme, 'I was clever.'") is one sentence said; one
  // whose tag ends on a stop ("'Made can be unmade,' says Orme. 'That is all.'") is two.
  static parted(text: string): Part[] {
    const line = this.curled(text), out: Part[] = [];
    let open = '';
    for (const s of SpeechTurns.spans(line)) {
      const run = line.slice(s.from + (s.quoted ? 1 : 0), s.to).trim(), stopped = /[.!?…]$/.test(run);
      open = s.quoted ? (open ? `${open} ${run}` : run) : open;
      if (open && stopped) { out.push(...this.spoken(open)); open = ''; }
      if (!s.quoted) {
        out.push(...Sentences.split(run.replace(/^[\s,;:—–]+/, '')).filter(t => this.words(t) >= 4)
          .map(t => ({ channel: 'narration' as const, text: t })));
      }
    }
    return open ? [...out, ...this.spoken(open)] : out;
  }

  private static spoken(said: string): Part[] {
    return Sentences.split(said.replace(/[,;—–]$/, '.')).map(t => ({ channel: 'speech' as const, text: t }));
  }

  private static kyr(file: string): Carried[] {
    const rows = file.endsWith('.kyrt') ? this.said(file) : [];
    const strings = KyrStrings.read(file).strings.filter(s => !this.labels.has(s.keyword) && this.sentence(s.text));
    return [...rows, ...strings].flatMap(s => this.noted.has(s.keyword)
      ? Sentences.split(Typography.curl(this.plain(s.text))).map(text => this.carried(s, 'note', text))
      : this.parted(s.text).map(p => this.carried(s, p.channel, p.text)));
  }

  // A template's lines for the generator that are words (">> advice: Go up by the field path"), as SpeechCorpus
  // reads them.
  private static said(file: string): Told[] {
    return readFileSync(file, 'utf8').split('\n').flatMap((row, i) => /^\s*>>/.test(row)
      ? SpeechCorpus.told(row).filter(t => this.words(t) >= 4).map(text => ({ file, line: i + 1, keyword: '>>', text }))
      : []);
  }

  private static carried(s: Told, channel: Channel, text: string): Carried {
    return { file: s.file, line: s.line, channel, text, words: this.words(text), keyword: s.keyword,
      ...this.endings.test(s.keyword) || this.epilogues.test(s.file) ? { after: true as const } : {} };
  }

  // A scene script's words (SceneProse), each with the kind of the page it is told on (SCENE, CHAPTER, ENDING).
  private static scene(file: string, text: string): Carried[] {
    const pages = SceneScript.read(text, file).pages;
    return SceneProse.lines(text, file).filter(l => l.kind === 'speech' || this.sentence(l.text)).flatMap(l => {
      const keyword = pages.findLast(p => p.line <= l.line)?.kind ?? l.kind;
      return this.parted(l.text).map(p => this.carried({ file, line: l.line, keyword, text: '' }, p.channel, p.text));
    });
  }

  static read(file: string): Carried[] {
    if (SceneModules.is(file)) { return this.scene(file, readFileSync(file, 'utf8')); }
    if (/\.kyrt?$/.test(file)) { return this.kyr(file); }
    // A table written by a tool from another source (its `about` says so) is no authored prose.
    if (/^\s*\{\s*"about":\s*"Generated by /.test(readFileSync(file, 'utf8').slice(0, 200))) { return []; }
    return SpeechCorpus.read(file).filter(l => this.sentence(l.text))
      .flatMap(l => this.parted(l.text).map(p => this.carried({ ...l, keyword: 'table' }, p.channel, p.text)));
  }
}

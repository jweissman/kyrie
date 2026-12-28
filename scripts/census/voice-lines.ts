// Everything each person of the corpus says, by speaker (scripts/census/voices.ts): only the words between marks.
// - Kyr and its templates (KyrStrings): a Topic's told words (Says, Otherwise, again) belong to the person it is
//   `with`; a Person's own lines (Greets, Farewell, Warns, Joins, Pleads) are theirs; an Action's Result and
//   Otherwise are its Speaker's where it declares one. A speech the company makes inside them ("'They don't know,'
//   you say.") is passed over.
// - scene scripts and personas (SceneScript): a speech beat is its speaker's, whose capitals are resolved to a
//   person of the module where they can be (the page's own person, or the one of its cast with that name), else
//   kept as written; a bare title (MRS, CAPTAIN) that resolves to nobody is kept apart file by file. YOU is the
//   company and is passed over.
// A speaker is known within their module (the directory of the file), and carries the Manner declared for them, if
// any. An answer is a line said when asked (a Topic, an act, a scene's page); the rest is a greeting or a leave.
import { readFileSync } from 'node:fs';
import { basename, dirname } from 'node:path';
import { type ScenePage, SceneModules, SceneScript } from 'kyr-lang';
import { KyrStrings, type KyrString } from './kyr-strings';
import { ProseChannels } from './prose-channels';

export interface Spoken { file: string; line: number; answer: boolean; sentences: string[] }
export interface Speaker { key: string; module: string; id: string; manner?: string; lines: Spoken[];
  sentences: number; firstHour: boolean }
interface Cast { names: Map<string, string[]>; manners: Map<string, string> }
interface Said extends Spoken { id: string }

export class VoiceLines {
  private static readonly answered = /^(Says|says|Otherwise|otherwise|again|then|Result)$/;
  private static readonly greeted = /^(Greets|again|Farewell|Warns|Joins|Pleads|Remarks|Leaves|Resents|Objects)$/;
  private static readonly titles = new Set(['mrs', 'mr', 'miss', 'dame', 'old', 'master', 'mother', 'father',
    'brother', 'sister', 'captain', 'sergeant', 'alderman', 'the', 'a', 'one', 'lady', 'lord', 'sir', 'dr', 'ma',
    'young', 'first', 'second', 'third', 'voice', 'man', 'woman', 'boy', 'girl', 'child', 'all']);
  // The company's own speech inside somebody's told words.
  private static readonly own = new RegExp(String.raw`‘[^‘’]*(?:’[a-z][^‘’]*)*’,? you (?:say|ask|tell|answer|call)`
    + String.raw`[^.‘]*\.?|\b[Yy]ou (?:say|ask|tell|answer|call)[^.‘]{0,40}[,:] ‘[^‘’]*(?:’[a-z][^‘’]*)*’`, 'g');

  static module(file: string): string { return dirname(file).replace(/^data\//, ''); }
  static ident(label: string): string { return label.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, ''); }

  // The sentences said in a told string, the company's own left out.
  static said(text: string): string[] {
    const theirs = ProseChannels.curled(text).replace(this.own, ' ');
    return ProseChannels.parted(theirs).filter(p => p.channel === 'speech').map(p => p.text);
  }

  private static speakerOf(s: KyrString): { id: string; answer: boolean } | undefined {
    const b = s.block;
    if (b?.head === 'Topic' && b.who && this.answered.test(s.keyword)) { return { id: b.who, answer: true }; }
    if (b?.head === 'Person' && this.greeted.test(s.keyword)) { return { id: b.id, answer: false }; }
    if (b?.head === 'Action' && b.speaker && this.answered.test(s.keyword)) { return { id: b.speaker, answer: true }; }
    return undefined;
  }

  static kyr(file: string, cast: Cast): Said[] {
    const read = KyrStrings.read(file);
    for (const b of read.blocks) { if (b.head === 'Person' && b.manner) { cast.manners.set(b.id, b.manner); } }
    return read.strings.flatMap(s => {
      const by = this.speakerOf(s), sentences = by ? this.said(s.text) : [];
      return by && sentences.length ? [{ file, line: s.line, id: by.id, answer: by.answer, sentences }] : [];
    });
  }

  // The person a page belongs to: a person's own page, or the one a scene is `with`.
  private static ownerOf(page: ScenePage): string | undefined {
    return page.kind === 'PERSON' ? page.id : /\bwith ([\w-]+)/.exec(page.head)?.[1];
  }

  // Whether these words name somebody: their id, or words of the name their page gives them.
  private static named(who: string, words: string[], cast: Cast): boolean {
    return words.every(w => who === w || (cast.names.get(who) ?? []).includes(w));
  }

  private static resolve(label: string, page: ScenePage, cast: Cast, file: string): string {
    const words = label.toLowerCase().split(/\s+/), owner = this.ownerOf(page), id = this.ident(label);
    if (owner && this.named(owner, words, cast)) { return owner; }
    const found = [...cast.names.keys()].filter(who => this.named(who, words, cast));
    if (found.length === 1) { return found[0]!; }
    if (owner && page.kind === 'PERSON') { return owner; }
    return words.every(w => this.titles.has(w)) ? `${id}@${basename(file)}` : id;
  }

  // A module's cast as its scripts name it: each person's page, the words of their name, and their manner.
  private static casting(file: string, cast: Cast) {
    for (const page of SceneScript.read(readFileSync(file, 'utf8'), file).pages.filter(p => p.kind === 'PERSON')) {
      const name = /^:?\s*([^,]*)/.exec(page.head)?.[1] ?? '';
      cast.names.set(page.id, [...page.id.split('_'), ...name.toLowerCase().split(/[^a-z’'-]+/).filter(Boolean)]);
      const manner = page.beats.flatMap(b => b.kind === 'plain' ? /^Manner (\w+)/.exec(b.text)?.[1] ?? [] : [])[0];
      if (manner) { cast.manners.set(page.id, manner); }
    }
  }

  static scene(file: string, cast: Cast): Said[] {
    return SceneScript.read(readFileSync(file, 'utf8'), file).pages.filter(p => p.kind !== 'THING').flatMap(page =>
      page.beats.flatMap(b => {
        if (b.kind !== 'speech' || /^(YOU|PROTAGONIST)$/.test(b.speaker) || !b.words.trim()) { return []; }
        const sentences = ProseChannels.sentences(b.words);
        return [{ file, line: b.line, id: this.resolve(b.speaker, page, cast, file), answer: page.kind !== 'PERSON',
          sentences }];
      }));
  }

  // Every speaker with at least so many sentences said, the most first.
  static speakers(min = 8, files = ProseChannels.files()): Speaker[] {
    const modules = new Map<string, string[]>();
    for (const f of files.filter(x => /\.(kyrt?|scene|persona)$/.test(x))) {
      modules.set(this.module(f), [...modules.get(this.module(f)) ?? [], f]);
    }
    return [...modules].flatMap(([module, list]) => this.moduleSpeakers(module, list))
      .filter(s => s.sentences >= min).sort((a, b) => b.sentences - a.sentences || a.key.localeCompare(b.key));
  }

  private static moduleSpeakers(module: string, files: string[]): Speaker[] {
    const cast: Cast = { names: new Map(), manners: new Map() }, scripts = files.filter(f => SceneModules.is(f));
    scripts.forEach(f => { this.casting(f, cast); });
    const said = [...files.filter(f => !SceneModules.is(f)).flatMap(f => this.kyr(f, cast)),
      ...scripts.flatMap(f => this.scene(f, cast))];
    const by = new Map<string, Said[]>();
    for (const s of said) { by.set(s.id, [...by.get(s.id) ?? [], s]); }
    return [...by].map(([id, lines]) => ({ key: `${module}/${id}`, module, id, manner: cast.manners.get(id),
      lines, sentences: lines.reduce((n, l) => n + l.sentences.length, 0),
      firstHour: ProseChannels.firstHour.test(`data/${module}/`) }));
  }
}

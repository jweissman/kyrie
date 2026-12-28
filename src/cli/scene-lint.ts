import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { ModuleParser, SceneGlossary, SceneLowering, SceneOptions, SceneProse, SceneScript, SceneTraps,
  type ScriptLine } from 'kyr-lang';
import { CanonVocabulary } from '../canon/canon-vocabulary';
import { ClauseLoad } from '../presentation/clause-load';
import { SpeechMeasure } from '../presentation/speech-measure';
import { SpeechProse } from '../presentation/speech-prose';
import { Sentences } from '../presentation/sentences';
import type { Finding } from './kyr-lint';
import { PersonaLint } from './persona-lint';
import { SceneTexts } from './scene-texts';

// A scene script read as its author wrote it (OR-5635): each fault said at the script's own line and column
// (`folk.scene:42:7`), never at the Kyr it lowers to. A folder's scripts are one module, lowered at once: a line that
// cannot be lowered, or Kyr that does not read, is an error (SceneMap says it at the script's line). The prose rules
// are advice, each on the line it finds: a turn past three things or five lines (OR-2500), the rules on dialogue
// (OR-2502), a sentence that chains clause on clause (ClauseLoad), and a sentence of narration perceived by two senses
// at once (a sense to a sentence: the narratology of 1 December).
export class SceneLint {
  static readonly root = resolve(import.meta.dir, '../..');
  private static readonly senses: Record<string, RegExp> = {
    sight: /\b(see|sees|saw|seen|look|looks|looked|watch|watches|watched|glimpse|glimpses)\b/i,
    sound: /\b(hear|hears|heard|listen|listens|listened)\b/i,
    smell: /\b(smell|smells|smelled|smelt|sniff|sniffs|reek|reeks)\b/i,
    touch: /\b(feel|feels|felt|touch|touches|touched)\b/i,
    taste: /\b(taste|tastes|tasted)\b/i,
  };
  // prose: the rules on dialogue too (`bin/kyrie lint` has them from the speech corpus already).
  static findings(files: readonly string[], opts: { speech?: boolean; overused?: ReadonlySet<string> } = {})
    : Finding[] {
    const dirs = [...new Set(files.map(f => dirname(f)))];
    return [...dirs.flatMap(d => this.compiled(files.filter(f => dirname(f) === d))),
      ...files.flatMap(file => [...this.prose(file, opts), ...this.flow(file), ...this.fenced(file)])];
  }
  // A Kyr fence in a script is an error (the owner, 9 December: "forbid Kyr fences unless they're absolutely
  // required"; OR-8097), but one the allowlist names (doc/architecture/scene-fences.json: its file, its lines and the
  // dialect gap it stands in for), whose count only falls (test/small/scene-fences).
  static readonly allowed = 'doc/architecture/scene-fences.json';
  private static kept?: { file: string; from: number; to: number; gap: string }[];
  static allowlist(): { file: string; from: number; to: number; gap: string }[] {
    const path = join(this.root, this.allowed);
    return this.kept ??= existsSync(path) ? (JSON.parse(readFileSync(path, 'utf8')) as {
      fences: { file: string; from: number; to: number; gap: string }[] }).fences : [];
  }
  // The game's own scripts (data/); a fixture or a script outside the repository is its own author's.
  static fenced(file: string): Finding[] {
    if (!this.shown(file).startsWith('data/')) { return []; }
    const text = readFileSync(file, 'utf8');
    if (!text.includes('```kyr')) { return []; }
    let read;
    try { read = SceneScript.read(text, file); } catch { return []; }
    const shown = this.shown(file), allowed = this.allowlist().filter(a => a.file === shown);
    return [...read.lead, ...read.pages.flatMap(p => p.beats)].flatMap(b => b.kind !== 'fence'
      || allowed.some(a => a.from === b.line) ? [] : [{ level: 'error' as const, check: 'script fence',
        where: `${shown}:${b.line}:1`, message: 'a Kyr fence in a script: say it in the dialect (or, where the dialect '
          + `cannot yet, name the gap in ${this.allowed})` }]);
  }
  // A page of choices that leads nowhere, in a script whose pages say where they go (SceneOptions.nowhere: OR-8097).
  static flow(file: string): Finding[] {
    let read;
    try { read = SceneScript.read(readFileSync(file, 'utf8'), file); } catch { return []; }
    // A condition said as `not <phrase>` where the glossary has the phrase's opposite: say the opposite (OR-8097).
    const awkward = (SceneGlossary.of(read)?.awkward(read) ?? []).map(a => ({ level: 'warning' as const,
      check: 'script words', where: `${this.shown(file)}:${a.line}:1`,
      message: `"${a.said}": say "${a.opposite}", the glossary's own words for it` }));
    // What lowers without complaint and plays otherwise than it reads (SceneTraps): a line spoken unheard in the dark.
    const traps = SceneTraps.of(read).map(t => ({ level: t.level, check: t.check,
      where: `${this.shown(file)}:${t.line}:1`, message: t.message }));
    return [...awkward, ...traps, ...SceneOptions.nowhere(read).map(n => ({ level: 'warning' as const, check: 'script flow',
      where: `${this.shown(file)}:${n.line}:1`, message: `${n.page} leads nowhere: no line of it ends in -> <page>, `
        + '-> next or -> back' }))];
  }
  // The folder's scripts lowered and read as Kyr: whatever fails, said at the script's place. The folder's own Kyr
  // files (a script's companions: what prose cannot say, its kinds among them) are read first, into the same
  // vocabulary, as the module reads them; their own faults are the Kyr lint's to say.
  static compiled(files: readonly string[]): Finding[] {
    const texts = files.map(file => ({ file, text: readFileSync(file, 'utf8') }));
    const context = CanonVocabulary.context(), dir = dirname(files[0]!);
    const own = (existsSync(dir) ? readdirSync(dir).filter(f => f.endsWith('.kyr')).sort() : [])
      .map(f => readFileSync(join(dir, f), 'utf8'));
    for (const kyr of own) {
      try { ModuleParser.parseWithin(context, kyr); } catch { /* the Kyr lint's */ }
    }
    try {
      // What they name is found there too, as the module's loading finds it (`toward the Wardens' Orchard`).
      const { modules: lowered, shut } = SceneLowering.lower(texts, SceneTexts.phrases(this.root), undefined, own);
      const compiled = lowered.flatMap(m => {
        // An opening's slots ({held}, {held_lying}) filled as the world fills them for a life (PersonaLint.filled).
        try { ModuleParser.parseWithin(context, PersonaLint.filled(dirname(m.file), m.kyr)); return []; } catch (e) {
          return [this.error('compile', m.file, (e as Error).message)];
        }
      });
      // A person's own file binds every name it writes, or says where it does not (OR-7445).
      return [...compiled, ...compiled.length ? [] : PersonaLint.findings(lowered, texts, context), ...shut.map(s =>
        ({ level: 'warning' as const, check: 'script flow', where: `${this.shown(s.file)}:${s.line}:1`,
          message: `-> ${s.to} may leave its page shut: it stands when ${s.when}, and nothing here says so of `
            + `${s.missing.join(', ')}. Say the change at the choice, in brackets` }))];
    } catch (e) { return [this.error('lower', files[0]!, (e as Error).message)]; }
  }
  // A file of the game's own named from its root, wherever the command is run; any other as given.
  private static shown(file: string): string {
    const full = resolve(file);
    return full.startsWith(`${this.root}/`) ? full.slice(this.root.length + 1) : file;
  }
  private static error(check: string, file: string, message: string): Finding {
    const at = /^(\S+?):(\d+):(\d+): ([\s\S]*)$/.exec(message.replace(/^[^\n]*?Invalid Kyr module: /, ''));
    return at ? { level: 'error', check: `script ${check}`, where: `${this.shown(at[1]!)}:${at[2]}:${at[3]}`,
      message: at[4]! } : { level: 'error', check: `script ${check}`, where: this.shown(file), message };
  }
  static prose(file: string, opts: { speech?: boolean; overused?: ReadonlySet<string> }): Finding[] {
    let lines: ScriptLine[];
    try { lines = SceneProse.lines(readFileSync(file, 'utf8'), file); } catch { return []; }
    return lines.flatMap(l => this.faults(l, `${this.shown(file)}:${l.line}:${l.column}`, opts));
  }
  private static faults(l: ScriptLine, where: string, opts: { speech?: boolean; overused?: ReadonlySet<string> })
    : Finding[] {
    const advice = this.advice.bind(this, where);
    if (l.kind === 'speech') {
      const words = l.text.replace(/^'|'$/g, ''), things = SpeechProse.said(l.text)
        .reduce((n, s) => n + SpeechMeasure.said(s), 0);
      return [...SpeechMeasure.over(things, words) ? [advice('turn', `${things} things said in one turn, `
        + `${SpeechMeasure.drawn(words)} lines (three things and five lines at most: cut it into two lines)`)] : [],
      ...opts.speech ? SpeechProse.faults(l.text, opts.overused).map(f => advice(`speech ${f.rule}`,
        `${f.match}: "${f.sentence.slice(0, 90)}"`)) : []];
    }
    return Sentences.split(l.text).flatMap(s => [
      ...ClauseLoad.heavy(s) ? [advice('clauses', `a sentence that chains clause on clause: "${s.slice(0, 90)}"`)] : [],
      ...this.sensed(s).length > 1 ? [advice('senses', `${this.sensed(s).join(' and ')} in one sentence (a sense to a `
        + `sentence): "${s.slice(0, 90)}"`)] : []]);
  }
  private static advice(where: string, check: string, message: string): Finding {
    return { level: 'advice', check: `script ${check}`, where, message };
  }
  private static sensed(sentence: string): string[] {
    return Object.entries(this.senses).filter(([, re]) => re.test(sentence)).map(([sense]) => sense);
  }
}

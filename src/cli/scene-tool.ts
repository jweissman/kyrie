import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, join } from 'node:path';
import { DeclaredLines, ModuleParser, SceneLowering, SceneModules, type Seam, type SceneLowered } from 'kyr-lang';
import { CanonVocabulary } from '../canon/canon-vocabulary';
import { NodeBundleSource } from '../campaign/node-bundle-source';
import { PlaySession } from '../session/play-session';
import { ConsequenceCensus } from './consequence-census';
import { SceneLint } from './scene-lint';
import { ScenePlay } from './scene-play';
import { SpeechCorpus } from './speech-corpus';
import { SpeechLint } from './speech-lint';

// The scene script's tool (OR-5630; doc/design/direction-2026-12-01-authoring.md (archived: docs-prune-2026-12-28)):
// `kyrie scene lower <file|dir>…`
// prints the World Kyr a module's scripts lower to, and their seam report: every line the engine can only fictionalise
// (an act's words claiming a change it writes nowhere, a camera with no hint, a montage, a line only heard, an act no
// phrase reads), each with the capability it asks for. A line that cannot be lowered fails it (exit 1).
export class SceneTool {
  static readonly usage = ['usage: bin/kyrie scene lower <file.scene | adventure dir>… [--seams] (the Kyr, then the seams)',
    '       bin/kyrie scene lint <file.scene | adventure dir>…  (each fault at the script\'s line and column)',
    '       bin/kyrie scene play <file.scene> [--watch] [--seed s] [step …]  (played from its head; again on each save)',
  ].join('\n');
  static files(paths: readonly string[]): string[] {
    return paths.flatMap(p => statSync(p).isDirectory()
      ? readdirSync(p).filter(f => SceneModules.is(f)).sort().map(f => join(p, f)) : [p]);
  }
  static async main(args: string[]): Promise<number> {
    const [mode, ...rest] = args, paths = rest.filter(a => !a.startsWith('--'));
    if (mode === 'play') { return ScenePlay.main(rest); }
    if (!paths.length || !['lower', 'lint'].includes(mode ?? '')) { console.error(this.usage); return 1; }
    const files = this.files(paths);
    if (mode === 'lint') { return this.lint(files) || await this.loads(paths) | await this.stands(files); }
    let lowered: SceneLowered;
    try {
      lowered = SceneLowering.lower(files.map(f => ({ file: f, text: readFileSync(f, 'utf8') })),
        await SceneModules.phrases(NodeBundleSource.shared));
    } catch (e) { console.error(e instanceof Error ? e.message : String(e)); return 1; }
    if (!rest.includes('--seams')) {
      // Its head's values each printed as its Kyr (DeclaredLines.text): what they stand for.
      for (const m of lowered.modules) {
        console.log(`// ${m.file}, lowered (bin/kyrie scene lower)\n${DeclaredLines.text(m.kyr)}`);
      }
    }
    const seams = [...lowered.seams, ...this.claims(lowered)];
    console.log(this.report(seams, lowered));
    return seams.some(s => s.error) ? 1 : 0;
  }
  // Every fault of the scripts, at its line and column: errors fail it (exit 1), advice is for the author.
  static lint(files: readonly string[]): number {
    const lines = SpeechCorpus.lines(), findings = SceneLint.findings(files,
      { speech: true, overused: SpeechLint.overused(lines) });
    for (const f of findings) { console.log(`${f.where}: ${f.level} ${f.check}: ${f.message}`); }
    const errors = findings.filter(f => f.level === 'error').length;
    console.log(`// ${files.length} scripts: ${errors} errors, ${findings.length - errors} to look at`);
    return errors ? 1 : 0;
  }
  // An adventure's scripts linted clean must also load (OR-7830): a raised line can lower to a call its module never
  // declares, which only compiling the campaign finds. An adventure dir with a campaign of its name is loaded.
  static async loads(paths: readonly string[]): Promise<number> {
    let failed = 0;
    for (const p of paths.filter(x => statSync(x).isDirectory())) {
      const campaign = join('data/campaigns', `${basename(p)}.campaign.json`);
      if (!existsSync(campaign)) { continue; }
      try { await PlaySession.start(campaign, 'lint', NodeBundleSource.shared); } catch (e) {
        console.log(`${p}: error load: the module does not load: ${(e as Error).message.split('\n')[0]}`);
        failed = 1;
      }
    }
    return failed;
  }
  // A brick linted clean must also stand (OR-12484): it is put in the small world made for its sockets (BrickWorld), as
  // `scene play` plays it, so that a skill or a beast there is none of, or a word of rules it does not ask for, is said
  // here and not by the first specification that installs it. Yes where one does not.
  static async stands(files: readonly string[], print: (line: string) => void = console.log): Promise<number> {
    let failed = 0;
    for (const file of files) {
      try { await ScenePlay.alone(file); } catch (e) {
        const first = (e as Error).message.split('\n')[0]!.replaceAll(`${NodeBundleSource.root}/`, '');
        const said = `${first}${this.wanting(first)}`;
        print(said.includes(basename(file)) ? said.replace(/^(\S+:\d+:\d+): /, '$1: error stand: ')
          : `${file}: error stand: the scene does not load: ${said}`);
        failed = 1;
      }
    }
    return failed;
  }
  // The shared rules that have a word a scene uses and does not ask for (`rules:` in its head), said with the fault.
  private static wanting(fault: string): string {
    const word = /^Unknown function or arity: (\w+)\(/.exec(fault)?.[1], dir = join(NodeBundleSource.root, 'data/rules');
    const named = word ?? /^Invalid argument (\w+) in /.exec(fault)?.[1];
    const declared = new RegExp(word ? `\\b(?:Relation|Measure|Query) ${word}\\(` : `\\bEntity ${named}:`);
    const has = named && readdirSync(dir).filter(f => f.endsWith('.kyr'))
      .find(f => declared.test(readFileSync(join(dir, f), 'utf8')));
    return has ? ` (a word of data/rules/${has}: add ${basename(has, '.kyr')} to the scene's \`rules:\`)` : '';
  }
  // Each act whose words claim a change now (ConsequenceCensus) of a kind it writes nowhere: told, not done.
  private static claims(lowered: SceneLowered): Seam[] {
    return lowered.modules.flatMap(m => {
      let module;
      try { module = ModuleParser.parseWithin(CanonVocabulary.context(), m.kyr); } catch { return []; }
      return module.actions.flatMap(a => {
        const unwritten = ConsequenceCensus.unwritten(a), at = lowered.origins[a.id];
        return unwritten.length && at ? [{ file: at.file, line: at.line, kind: 'narration' as const, text: a.name,
          wants: `its words claim ${unwritten.join(', ')}: an act that writes it (${unwritten.map(k =>
            ConsequenceCensus.writing(k)).join('; ')})` }] : [];
      });
    });
  }
  static report(seams: readonly Seam[], lowered: SceneLowered): string {
    const c = lowered.counts, sorted = [...seams].sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line);
    return [`// Seams: ${seams.length} (${seams.filter(s => s.error).length} that fail it)`,
      ...sorted.map(s => `//   ${s.file}:${s.line} ${s.kind}${s.error ? ' (fails)' : ''}: ${s.text} — wants ${s.wants}`),
      `// ${c.files} files, ${c.lines} lines; pages ${Object.entries(c.pages).map(([k, n]) => `${n} ${k}`).join(', ')};`
        + ` ${c.fences} kyr fences of ${c.fenceLines} lines; ${c.inline} lines of Kyr in place`].join('\n');
  }
}

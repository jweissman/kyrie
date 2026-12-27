import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { DeclaredLines, SceneLowering, SceneMap, SceneModules } from 'kyr-lang';
import { SceneTexts } from './scene-texts';

// Where in its author's files a lint finding's declaration is ("data/situations/arcology/halls.kyr:105"), so that an
// advice names the line to change and not only the id the module's namespace gave it: found in the files of the
// campaign's own module of that id (beside its bundle), else in the one file of the repository's data that declares it
// (a standing scenario's).
export class LintSource {
  static readonly root = resolve(import.meta.dir, '../..');
  private static readonly texts = new Map<string, string>();
  private static data?: string[];
  // The campaigns of drawn worlds being linted (`kyrie lint --world`): not files, but their standing scenarios'
  // declarations are in data/ (data/situations/walk/gathering.kyr), and found there.
  static readonly drawn = new Set<string>();
  // What `bin/kyrie new` writes for an adventure's pitch, for its author to write over, and whether a campaign says it
  // still (OR-12782: four adventures were handed in with it).
  static readonly blankPitch = 'What is asked, and why it matters.';
  static pitchIsBlank(campaign: string): boolean {
    const path = resolve(this.root, campaign);
    return campaign.endsWith('.json') && existsSync(path)
      && (JSON.parse(readFileSync(path, 'utf8')) as { pitch?: { text?: string } }).pitch?.text === this.blankPitch;
  }
  // `path:line: ` before the message, or nothing where it is not found once, or the campaign is not a file (a module
  // written in a spec) and not a drawn world's.
  static at(campaign: string, id: string, keyword: string): string {
    const parts = id.split('__'), local = parts.pop()!, module = parts[0];
    const declares = new RegExp(`\\b${keyword}\\s+${local}\\b`);
    const path = resolve(this.root, campaign), file = campaign.endsWith('.json') && existsSync(path);
    if (!file && !this.drawn.has(campaign)) { return ''; }
    const found = module && file ? this.declaring(this.files(this.bundle(path, module)), declares) : [];
    // (Not the shared rules': a name a module shares with them is declared there too.)
    const hits = found.length ? found : this.declaring(this.data ??= this.files(join(this.root, 'data'))
      .filter(f => !f.includes('/data/rules/')), declares, module);
    // Of two in data, the one in a directory of its module's name (walk's riot_breaks, not Tessary's).
    const mine = hits.length > 1 && module ? hits.filter(f => f.includes(`/${module}/`)) : hits;
    if (mine.length !== 1) { return ''; }
    const text = this.text(mine[0]!), lines = text.split('\n'), line = lines.findIndex(l => declares.test(l)) + 1;
    // A scene script's declaration is said at the script's own line and column (OR-5635).
    const place = SceneModules.is(mine[0]!) ? SceneMap.at(text, line, lines[line - 1]!.search(/\S/) + 1) : undefined;
    return place ? `${mine[0]!.slice(this.root.length + 1)}:${place.line}:${place.column}: `
      : `${mine[0]!.slice(this.root.length + 1)}:${line}: `;
  }
  // The files that declare it: of the Kyr as written first, and only where none does, of the scene scripts lowered (a
  // folder's scripts are lowered at once, which across data/ costs seconds: the corpus raised, OR-7825).
  // Those in a directory of its module's name are read first (walk's riot_breaks, not Tessary's).
  private static declaring(files: readonly string[], declares: RegExp, module?: string): string[] {
    const mine = files.filter(f => !!module && f.includes(`/${module}/`));
    for (const group of [mine, files.filter(f => !mine.includes(f))]) {
      for (const scripts of [false, true]) {
        const hits = group.filter(f => SceneModules.is(f) === scripts && declares.test(this.text(f)));
        if (hits.length) { return hits; }
      }
    }
    return [];
  }
  // The directory of the campaign's module of that id, by its bundle.
  private static bundle(path: string, module: string): string | undefined {
    const modules = (JSON.parse(readFileSync(path, 'utf8')) as { modules?: { id: string; bundle?: string }[] })
      .modules ?? [];
    const bundle = modules.find(m => m.id === module)?.bundle;
    return bundle ? dirname(resolve(dirname(path), bundle)) : undefined;
  }
  private static files(dir: string | undefined): string[] {
    if (!dir || !existsSync(dir)) { return []; }
    return readdirSync(dir).sort().flatMap(f => {
      const p = join(dir, f);
      return statSync(p).isDirectory() ? this.files(p) : f.endsWith('.kyr') || SceneModules.is(f) ? [p] : [];
    });
  }
  // A .kyr as written; a scene script as the Kyr it lowers to, its folder's scripts lowered at once.
  private static text(file: string): string {
    let text = this.texts.get(file);
    if (text === undefined && SceneModules.is(file)) {
      const dir = dirname(file);
      const scenes = readdirSync(dir).filter(f => SceneModules.is(f)).sort().map(f => join(dir, f));
      const lowered = SceneLowering.lower(scenes.map(f => ({ file: f, text: readFileSync(f, 'utf8') })),
        SceneTexts.phrases(this.root));
      for (const m of lowered.modules) { this.texts.set(m.file, DeclaredLines.text(m.kyr)); }
      text = this.texts.get(file) ?? '';
    }
    if (text === undefined) { text = readFileSync(file, 'utf8'); this.texts.set(file, text); }
    return text;
  }
}

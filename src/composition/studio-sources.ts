import { SceneLowering, SceneModules, Wikilinks, type ActionIdentity, type SceneLowered } from 'kyr-lang';
import type { BundleSource } from '../campaign/bundle-source';
import type { Campaign } from '../campaign/campaign';
import type { PlaySession } from '../session/play-session';
import { ScreenModel } from '../ui/screen-model';
import { ChoiceList, type Choice } from '../presentation/choice-list';

// Where a declaration is written: the file an author edits and its line (a scene script's own line, never the Kyr it
// lowers to), and the declaration it is, by its one identity (OR-7968).
export interface SourcePlace { file: string; line: number; column: number; installation: string; declaration: string }
// A row of the frame and a line it told, each with its source where one is written (the studio's view, OR-8136).
export interface StudioRow { label: string; command: string; source?: SourcePlace }
export interface StudioLine { text: string; id?: string; source?: SourcePlace }
export interface StudioView { rows: StudioRow[]; told: StudioLine[] }

// The minimal Studio's sources (OR-8136): a row's or a told line's declaration found in the files its installation was
// read from (InstalledModule.sources, kept in the studio alone: ModuleDrafts.studio), and, where it kept none (the
// shared rules, a module read before the studio began), in the corpus: the rules module of that name (`Module
// world_core`), else a folder of the installation's name. A scene script is lowered as its module lowers it (the
// lowering cache, KeptLowerings) and its declaration placed at the script's line: by the lowering's own record of where
// each act and observation was written (origins), else through the lowered line's map (SceneMap's). Nothing is
// modelled apart: the installed module's identities and the files as they are read.
export class StudioSources {
  private readonly modules = new Map<string, string>();
  private indexed = false;
  private readonly lowered = new Map<string, Promise<SceneLowered | undefined>>();
  constructor(private readonly campaign: Campaign, private readonly source: BundleSource,
    private readonly corpus: readonly string[] = []) {}
  // The frame as the session stands: each row offered with its source, and each line told of the last act and of the
  // place, with theirs.
  static async view(session: PlaySession, source: BundleSource, corpus: readonly string[] = []): Promise<StudioView> {
    const sources = new StudioSources(session.campaign, source, corpus), screen = ScreenModel.build(session.campaign);
    const offered = StudioSources.leaves(ChoiceList.explore(screen).flatMap(x => x.choices));
    const rows = await Promise.all(offered.map(async c => {
      const place = await sources.row(c.command);
      return { label: c.label, command: c.command, ...place ? { source: place } : {} };
    }));
    const last = session.campaign.history.at(-1), lines: { id?: string; text: string; act?: ActionIdentity }[] = [
      ...last?.response ? [{ text: last.response, ...last.act ? { act: last.act } : { id: last.action } }] : [],
      ...(last?.perceptions ?? []).map(p => ({ id: p.id, text: p.text })),
      ...screen.observed.map(o => ({ id: o.id, text: o.text }))];
    const told = await Promise.all(lines.filter((l, i) => l.text && lines.findIndex(o => o.text === l.text) === i)
      .map(async l => {
        const place = l.act ? await sources.declared(l.act) : l.id ? await sources.of(l.id) : undefined;
        return { text: l.text, ...l.id ? { id: l.id } : {}, ...place ? { source: place } : {} };
      }));
    return { rows, told };
  }
  // The rows a list offers, each a command (an opened list's under its heading, as the page draws it).
  private static leaves(list: readonly Choice[], trail = ''): { label: string; command: string }[] {
    return list.flatMap(c => c.children ? this.leaves(c.children, `${trail}${c.label} › `)
      : c.command ? [{ label: trail + c.label, command: c.command }] : []);
  }
  // A row's source: its act's declaration; for an act of the shared rules on something an author wrote (Talk to Wenna
  // Hale, a way), the declaration of that thing.
  async row(command: string): Promise<SourcePlace | undefined> {
    const m = /^([\w:]+?)(?:\((.*)\))?$/.exec(command.replace(/^follow:/, ''));
    if (!m) { return undefined; }
    const act = this.campaign.module.actions.find(a => a.id === m[1]), id = act?.identity;
    const authored = id && this.authored(id.installation);
    if (id && authored) { return this.declared(id); }
    for (const arg of (m[2] ?? '').split(',').map(a => a.trim()).filter(a => a.includes('__'))) {
      const place = await this.of(arg);
      if (place) { return place; }
    }
    return id ? this.declared(id) : undefined;
  }
  // Whether an installation is an author's own (its id is no shared rules module's).
  private authored(installation: string): boolean {
    return !/^(world|discovery|rules)_/.test(installation) && !installation.endsWith('_rules');
  }
  // An installed name's declaration: an act's by its identity, anything else by its installation's prefix.
  async of(id: string): Promise<SourcePlace | undefined> {
    const act = this.campaign.module.actions.find(a => a.id === id);
    if (act?.identity) { return this.declared(act.identity); }
    const at = id.indexOf('__');
    return at > 0 ? this.declared({ installation: id.slice(0, at), declaration: id.slice(at + 2) }) : undefined;
  }
  async declared(id: ActionIdentity): Promise<SourcePlace | undefined> {
    for (const files of [this.kept(id.installation), await this.found(id.installation)]) {
      const place = files.length ? await this.within(files, id.declaration) : undefined;
      if (place) { return { ...place, installation: id.installation, declaration: id.declaration }; }
    }
    return undefined;
  }
  // The files the installation was read from, as the studio kept them.
  private kept(installation: string): string[] {
    return this.campaign.installations.find(m => m.id === installation)?.sources ?? [];
  }
  // The corpus's files of an installation that kept none: the rules module of its name, or its own folder's.
  private async found(installation: string): Promise<string[]> {
    await this.index();
    const module = this.modules.get(installation);
    if (module) { return [module]; }
    return this.corpus.filter(p => p.includes(`/${installation}/`) && /\.(kyr|scene|persona)$/.test(p));
  }
  private async index(): Promise<void> {
    if (this.indexed) { return; }
    this.indexed = true;
    for (const p of this.corpus.filter(f => /\/rules\/[^/]+\.kyr$/.test(f))) {
      const id = /^\s*Module\s+(\w+)/.exec(await this.read(p) ?? '')?.[1];
      if (id && !this.modules.has(id)) { this.modules.set(id, p); }
    }
  }
  private readonly texts = new Map<string, string | undefined>();
  private async read(path: string): Promise<string | undefined> {
    if (!this.texts.has(path)) { this.texts.set(path, await this.source.read(path).catch(() => undefined)); }
    return this.texts.get(path);
  }
  private async within(files: readonly string[], name: string) {
    const scenes = files.filter(f => SceneModules.is(f)), kyr = files.filter(f => !SceneModules.is(f));
    for (const f of kyr) {
      const text = await this.read(f), at = text === undefined ? undefined : StudioSources.declaration(text, name);
      if (at) { return { file: f, ...at }; }
    }
    return scenes.length ? this.scene(scenes, name) : undefined;
  }
  // A scene script's declaration at the line its author wrote: the lowering's record, else the lowered line's map.
  private async scene(files: readonly string[], name: string) {
    const lowered = await this.lower(files);
    if (!lowered) { return undefined; }
    const origin = lowered.origins[name];
    if (origin) { return { file: origin.file, line: origin.line, column: 1 }; }
    for (const m of lowered.modules) {
      const at = StudioSources.declaration(m.kyr, name), line = at && m.map[at.line - 1]?.line;
      if (line) { return { file: m.file, line, column: 1 }; }
    }
    return undefined;
  }
  private lower(files: readonly string[]): Promise<SceneLowered | undefined> {
    const key = files.join('\u0000');
    let made = this.lowered.get(key);
    if (!made) {
      made = (async () => {
        const texts = await Promise.all(files.map(async file => ({ file, text: await this.read(file) ?? '' })));
        const links = texts.some(t => Wikilinks.has(t.text)) ? await SceneModules.links(this.source) : undefined;
        try {
          return SceneLowering.lower(texts, await SceneModules.phrases(this.source), links);
        } catch { return undefined; }
      })();
      this.lowered.set(key, made);
    }
    return made;
  }
  // Where a Kyr text declares a name: a declaration's word (Action, Topic, Observe, Person…) and the name after it, on
  // a line that is no comment; its line and column, 1-based.
  static declaration(text: string, name: string): { line: number; column: number } | undefined {
    const re = new RegExp(`\\b[A-Z][a-z]+\\s+(${name.replace(/[^\w]/g, '\\$&')})(?![\\w])`);
    const rows = text.split('\n');
    for (const [i, row] of rows.entries()) {
      const code = row.replace(/\/\/.*$/, ''), m = re.exec(code);
      if (m) { return { line: i + 1, column: m.index + m[0].length - m[1]!.length + 1 }; }
    }
    return undefined;
  }
}

// `kyrie studio [--port 8080]`: the minimal Studio (OR-8136; the owner, 9 December: "opening the source of an
// experienced scene, making a meaningful change, validating it and replaying it should become an extremely inexpensive
// operation"). It builds the reader once, unminified, and serves it; the page opened with ?studio shows each row's and
// line's source (file and line, opened in the editor by a vscode:// link) and says to this server which game it plays.
// On every save under data/ the files saved are linted: a scene script lowered and read as Kyr at its own lines (the
// scene lint), a Kyr file read within the canon's vocabulary; and, where the save brings no error, the page is given
// the saved texts: its engine reads them as saved, lowers again only what changed, and replays the game's commands to
// the same point. Nothing is rebuilt and nothing reloads. The campaign lint of the game's own world, drawn again as it
// was drawn, follows (some forty seconds for a drawn world, too long to wait on): what it finds that the world did not
// have before the first save is said beside the replay, as advice.
import { watch } from 'node:fs';
import { readdirSync, readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { KyrLint, type Finding } from './kyr-lint';
import { LintSource } from './lint-source';
import { SceneLint } from './scene-lint';
import { SiteBuild } from './site-build';
import { NodeBundleSource } from '../campaign/node-bundle-source';
import { DrawnWorld } from '../composition/drawn-world';
import { ModuleParser, SceneModules } from 'kyr-lang';
import { CanonVocabulary } from '../canon/canon-vocabulary';
import type { Transcript } from '../session/play-session';

// The game the page plays, as its transcript begins it: what the lint draws again.
type Begun = Pick<Transcript, 'scenario' | 'seed' | 'drawn' | 'party'>;
// What the page reads of the studio: where the files are, the save it is at (stamp), whether that save is linted
// (linting, ready, refused), the errors that refused it, every file saved since the studio began, as saved, and how
// long its lint took.
// world: the campaign lint of the game's world after the last save, once it is done.
export interface StudioState {
  root: string; stamp: number; state: 'idle' | 'linting' | 'ready' | 'refused'; findings: Finding[];
  files: Record<string, string>; ms?: number; saved?: number;
  world?: { stamp: number; state: 'linting' | 'done'; findings: Finding[]; ms?: number };
}
export class Studio {
  private readonly status: StudioState = { root: SiteBuild.root, stamp: 0, state: 'idle', findings: [], files: {} };
  private begun?: Begun;
  // The errors the game's world had before any save: a save is refused only for errors of its own.
  private known?: Promise<Set<string>>;
  private pending?: ReturnType<typeof setTimeout>;
  private readonly changed = new Set<string>();
  constructor(private readonly out: string) {}
  static async main(args: string[]) {
    // The world's lint, in a process of its own (it is CPU-bound for some forty seconds, and the server answers the
    // page meanwhile): the game's beginning given, its findings printed as JSON.
    if (args[0] === '--world') { console.log(JSON.stringify(await Studio.campaign(JSON.parse(args[1]!) as Begun))); return; }
    const port = Number(args[args.indexOf('--port') + 1] ?? 0) || 8080;
    const studio = new Studio(join(tmpdir(), 'kyrie-studio'));
    const started = performance.now();
    await SiteBuild.preview(studio.out, []);
    console.log(`Built the reader in ${Math.round(performance.now() - started)} ms.`);
    Bun.serve({ port, fetch: studio.respond.bind(studio) });
    studio.watch();
    console.log(`Studio: http://localhost:${port}/?studio — edits under data/ are linted and replayed in the page.`);
  }
  private async respond(request: Request): Promise<Response> {
    const path = new URL(request.url).pathname;
    if (path === '/__studio/session' && request.method === 'POST') {
      this.begin(await request.json() as Begun);
      return Response.json({ ok: true });
    }
    if (path === '/__studio') { return Response.json(this.status); }
    // The preview's own page asks for its stamp to reload; the studio's never reloads.
    if (path === '/__stamp') { return new Response(''); }
    return SiteBuild.serve(this.out, request);
  }
  // The game the page began (or replayed): its world's errors read once, before any save is linted against them.
  private begin(begun: Begun) {
    const same = JSON.stringify(begun) === JSON.stringify(this.begun);
    this.begun = begun;
    if (!same) { this.known = this.campaign().then(f => new Set(f.filter(x => x.level === 'error').map(Studio.key))); }
  }
  watch() {
    watch(join(SiteBuild.root, 'data'), { recursive: true }, (_event, file) => {
      if (file && /\.(kyr|scene|persona|mercy|json)$/.test(file)) { this.changed.add(join('data', file)); this.soon(); }
    });
  }
  private soon() {
    clearTimeout(this.pending);
    this.pending = setTimeout(() => { void this.lint(); }, 150);
  }
  // A save linted: refused for an error it brings, else given to the page with every file saved before it; and the
  // world's lint begun after it.
  async lint(): Promise<void> {
    const files = [...this.changed];
    this.changed.clear();
    const started = performance.now(), saved = Date.now(), stamp = this.status.stamp + 1;
    Object.assign(this.status, { stamp, state: 'linting', findings: [] });
    for (const f of files) { this.status.files[f] = await readFile(join(SiteBuild.root, f), 'utf8'); }
    const errors = Studio.quick(files).filter(f => f.level === 'error'), ms = Math.round(performance.now() - started);
    Object.assign(this.status, { state: errors.length ? 'refused' : 'ready', findings: errors, ms, saved });
    console.log(`${files.map(f => relative('data', f)).join(', ')}: ${errors.length ? `refused, ${errors.length} errors`
      : 'linted'} in ${ms} ms`);
    for (const e of errors) { console.log(`  ${e.check}: ${e.where}: ${e.message}`); }
    if (!errors.length) { void this.world(stamp); }
  }
  // The files saved read as their module reads them: each folder's scene scripts lowered and read as Kyr, at the
  // script's lines (SceneLint); a Kyr file parsed within the canon's vocabulary.
  static quick(files: readonly string[]): Finding[] {
    const dirs = [...new Set(files.filter(f => SceneModules.is(f)).map(f => dirname(join(SiteBuild.root, f))))];
    const scenes = dirs.flatMap(d => readdirSync(d).filter(f => SceneModules.is(f)).map(f => join(d, f)));
    const kyr = files.filter(f => f.endsWith('.kyr')).flatMap(f => {
      try { ModuleParser.parseWithin(CanonVocabulary.context(), readFileSync(join(SiteBuild.root, f), 'utf8')); return []; }
      catch (e) { return [{ level: 'error' as const, check: 'compile', where: f, message: (e as Error).message }]; }
    });
    return [...scenes.length ? SceneLint.findings(scenes) : [], ...kyr];
  }
  // The world's campaign lint after a save, one at a time: what it finds that the world had not before any save.
  private linting = Promise.resolve();
  private world(stamp: number): Promise<void> {
    this.linting = this.linting.then(async () => {
      if (stamp !== this.status.stamp || !this.begun) { return; }
      const started = performance.now();
      this.status.world = { stamp, state: 'linting', findings: [] };
      const known = await this.known ?? new Set<string>();
      const found = (await this.campaign()).filter(f => f.level === 'error' && !known.has(Studio.key(f)));
      this.status.world = { stamp, state: 'done', findings: found, ms: Math.round(performance.now() - started) };
      console.log(`  the world's lint: ${found.length} new errors in ${this.status.world.ms} ms`);
    });
    return this.linting;
  }
  // The campaign lint of the game's world, drawn again as it was drawn (its opening among it), from the files as saved,
  // run by a process of its own.
  private async campaign(): Promise<Finding[]> {
    if (!this.begun) { return []; }
    const run = Bun.spawn(['bun', join(SiteBuild.root, 'bin/kyrie'), 'studio', '--world', JSON.stringify(this.begun)],
      { cwd: SiteBuild.root, stdout: 'pipe', stderr: 'inherit' });
    const out = await new Response(run.stdout).text();
    await run.exited;
    try { return JSON.parse(out.trim().split('\n').at(-1) ?? '[]') as Finding[]; } catch {
      return [{ level: 'error', check: 'load', where: this.begun.scenario, message: out.slice(-800) }];
    }
  }
  static async campaign(begun: Begun): Promise<Finding[]> {
    try {
      const source = new NodeBundleSource();
      if (!begun.drawn) { return await KyrLint.campaign(begun.scenario, source); }
      const { world } = await DrawnWorld.drawn(begun.seed, begun.drawn, source);
      LintSource.drawn.add(world.path);
      return await KyrLint.campaign(world.path, world.source);
    } catch (error) {
      return [{ level: 'error', check: 'load', where: begun.scenario, message: (error as Error).message.slice(0, 800) }];
    }
  }
  private static key(this: void, f: Finding): string { return `${f.check}\u0000${f.where}\u0000${f.message}`; }
}

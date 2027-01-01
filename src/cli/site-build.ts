import { AssetCatalog } from './asset-catalog';
import { BattleRoll } from '../battle-roll';
import { Config } from '../ports/config';
import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import type { PluginBuilder } from 'bun';
import { Handbooks } from '../handbook/handbooks';
import { HandbookPublisher } from '../handbook/publish';
import { BuildStamp } from '../session/build-stamp';
import { HeadsMade } from './heads-made';
import { PackTelling } from '../presentation/pack-told';
import { HallPack } from '../survival/hall-pack';
import { CreaturesTold } from './creatures-told';
import { ScriptText } from './script-text';
import { StartSnapshotFiles } from './start-snapshot-files';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Ident } from '../../web/reader/ident';
import { EngineClient } from '../../web/reader/engine-client';
import { AuthoredTexts } from '../../web/engine/authored-texts';
import { OpeningPages } from '../creation/opening-pages';
import { Identity } from '../presentation/identity';
import { WorldDoor } from './world-door';
import { Deem } from 'deem';
import { BuiltAtlas } from '../../web/built-atlas';
import { Scenarios } from '../../web/scenarios';
import { CanonRuntime } from '../canon/canon-runtime';
import { CanonVocabulary } from '../canon/canon-vocabulary';
import { CatalogContext } from '../item-catalog';

// Static browser build: classic IIFE scripts plus HTML/CSS with relative URLs, so the site works from file://,
// a domain root, or a GitHub Pages repository subpath. Tests reuse bundle() to execute the browser artifact.
export class SiteBuild {
  static readonly root = resolve(import.meta.dir, '../..');
  // DEEM resolves its own ohm-js copy (same version); share one instance instead of shipping two.
  static singleOhm(this: void, build: PluginBuilder) {
    const ohm = Bun.resolveSync('ohm-js', SiteBuild.root);
    build.onResolve({ filter: /^ohm-js$/ }, () => ({ path: ohm }));
  }
  // node:crypto as the browser has it (web/node-crypto.ts): the bundler's own stand-in, crypto-browserify, was begun
  // whole as each script ran, 0.57 s of the engine's worker before its first answer (OR-7110).
  static webCrypto(this: void, build: PluginBuilder) {
    const shim = resolve(SiteBuild.root, 'web/node-crypto.ts');
    build.onResolve({ filter: /^(node:)?crypto$/ }, () => ({ path: shim }));
  }
  // DEEM's grammar as ohm's recipe of it, made here once: DEEM makes it of its source as it is loaded, a quarter of
  // what the engine's worker does before its first answer, and as long again of the page's own start (OR-13480).
  static deemRecipe(this: void, build: PluginBuilder) {
    build.onLoad({ filter: /[\\/]deem[\\/]src[\\/]deem\.ts$/ }, async ({ path }) => {
      const text = await readFile(path, 'utf8'), [before, after, ...more] = text.split('ohm.grammar(source)');
      if (after === undefined || more.length) { throw new Error('DEEM makes its grammar otherwise than the build knows'); }
      const recipe = (Deem.grammar as unknown as { toRecipe(): string }).toRecipe();
      return { contents: `${before}ohm.makeRecipe(${recipe})${after}`, loader: 'ts' };
    });
  }
  // What every script for the browser is built with.
  static readonly browser = [{ name: 'single-ohm', setup: SiteBuild.singleOhm },
    { name: 'web-crypto', setup: SiteBuild.webCrypto }, { name: 'deem-recipe', setup: SiteBuild.deemRecipe },
    { name: 'data-parsed', setup: ScriptText.parsed }];
  // And the engine's, without the authored files' texts (engine, below).
  static readonly engines = [{ name: 'files-apart', setup: ScriptText.apart }, ...SiteBuild.browser];
  // And the page's, without the grammars its engine reads with.
  static readonly pages = [{ name: 'grammars-apart', setup: ScriptText.grammars },
    { name: 'tables-apart', setup: ScriptText.tabled }, ...SiteBuild.browser];
  // The engine runs in a worker, from a script of its own beside the page's (see EngineClient and worker()).
  // And beside it the authored files' texts (AuthoredTexts, OR-13481), a script it names by its own stamp, so that an
  // engine reads none but those it was built with, whichever build the site has since become.
  // A build for browser tests also carries the test fixtures, so a test can play one, and an author's preview carries
  // the campaign's own directory; the bundle on disk carries data/ alone.
  static async engine(minify: boolean, dirs: string[] = []): Promise<{ engine: string; texts: string; at: string }> {
    // The adventures' heads, for the engine to hold: a page makes none (OR-9541).
    await HeadsMade.sure(this.root);
    await AssetCatalog.write(this.root);
    // Its catalog's abilities each lowered and found sound here, once, and not by each page (CanonRuntime.built,
    // BattleRoll.built).
    BattleRoll.whole();
    const files = dirs.length ? AssetCatalog.packed(await AssetCatalog.files(this.root, ['data', ...dirs]))
      : await readFile(join(this.root, 'web/bundles.generated.json'), 'utf8');
    const result = await Bun.build({ entrypoints: [join(this.root, 'web/engine/engine-worker.ts')], target: 'browser',
      format: 'iife', minify, plugins: SiteBuild.engines,
      define: { 'process.env.NODE_ENV': '"production"', KYRIE_BUILD: JSON.stringify(BuildStamp.placeholder),
        KYRIE_ENGINE_COMMIT: JSON.stringify(BuildStamp.committed),
        KYRIE_TEXTS: JSON.stringify(SiteBuild.textsAt(BuildStamp.placeholder)),
        // The engine's and the data's content hash, which the worlds made ahead are kept by (EngineAhead, OR-2711).
        KYRIE_CONTENT: JSON.stringify(StartSnapshotFiles.hash(this.root)),
        KYRIE_ABILITIES: JSON.stringify(JSON.stringify(CanonRuntime.arena())),
        KYRIE_ATLAS: JSON.stringify(BuiltAtlas.written()),
        // What there is to choose from, computed here rather than in the worker as it starts (Creation.catalog); not
        // for a build with fixtures, whose campaigns are its own.
        KYRIE_CATALOG: dirs.length ? 'undefined' : JSON.stringify(await SiteBuild.catalog()) } });
    if (!result.success) { throw new AggregateError(result.logs, 'Engine build failed'); }
    // The build is known by the engine it built: code and data hashed together, and written in where it is asked.
    // The commit is written in after (BuildStamp.commit): the stamp is the engine's, not the commit's.
    const text = ScriptText.plain(await result.outputs[0]!.text());
    const texts = ScriptText.plain(AuthoredTexts.script(files));
    const stamp = new Bun.CryptoHasher('sha256').update(text).update(texts).digest('hex').slice(0, 16);
    return { texts, at: SiteBuild.textsAt(stamp),
      engine: text.replaceAll(BuildStamp.placeholder, stamp).replaceAll(BuildStamp.committed, SiteBuild.commit()) };
  }
  private static textsAt(stamp: string): string { return `texts-${stamp}.js`; }
  // The catalog as the engine's worker would compute it, its setting and presentation installed as the worker's are.
  static async catalog(): Promise<string> {
    // Booted as every process here is (Kyrie.boot: the preload, or bin/kyrie), as the worker boots its own.
    const { Creation } = await import('../../web/engine/creation');
    return JSON.stringify(Creation.computed());
  }
  static async reader(out: string, minify = true, dirs: string[] = []) {
    const built = await this.engine(minify, dirs), engine = SiteBuild.worker(built.engine, built.at);
    // Not those of the build before, where one is made over another (an author's preview).
    const before = (await readdir(out)).filter(f => /^(?:texts|tables)-\w+\.js$/.test(f));
    for (const old of before) { await rm(join(out, old)); }
    await writeFile(join(out, built.at), built.texts);
    await writeFile(join(out, 'engine.js'), engine);
    const result = await Bun.build({ entrypoints: [join(this.root, 'web/reader/reader-main.tsx')], target: 'browser',
      format: 'iife', outdir: out, naming: 'mono.js', minify, sourcemap: minify ? 'linked' : 'none',
      plugins: SiteBuild.pages,
      // The same content hash as its engine's, which the first frames kept beside the site are taken by (KeptStart).
      define: { 'process.env.NODE_ENV': '"production"', KYRIE_COMMIT: JSON.stringify(SiteBuild.commit()),
        KYRIE_CONTENT: JSON.stringify(StartSnapshotFiles.hash(this.root)),
        KYRIE_ATLAS: JSON.stringify(BuiltAtlas.written()),
        KYRIE_TABLES: JSON.stringify(SiteBuild.tablesAt()),
        KYRIE_DEV: JSON.stringify(!minify) } });
    if (!result.success) { throw new AggregateError(result.logs, 'Reader build failed'); }
    const tables = await this.tables(out);
    const board = await Bun.build({ entrypoints: [join(this.root, 'web/reader/board/board-main.ts')], target: 'browser',
      format: 'iife', outdir: out, naming: 'board.js', minify, plugins: SiteBuild.browser });
    if (!board.success) { throw new AggregateError(board.logs, 'Board build failed'); }
    // The painter of floors, which the page begins in a worker of its own when a plan is first opened (PlanPainter).
    const plans = await Bun.build({ entrypoints: [join(this.root, 'web/reader/plans/plans-main.ts')], target: 'browser',
      format: 'iife', outdir: out, naming: 'plans.js', minify });
    if (!plans.success) { throw new AggregateError(plans.logs, 'Plans build failed'); }
    // The Spectrum's sound chip and tracker, run in an audio worklet (OR-2553): a module of its own the page adds.
    const ay = await Bun.build({ entrypoints: [join(this.root, 'web/reader/spectrum/ay-worklet.ts')], target: 'browser',
      format: 'esm', outdir: out, naming: 'ay.js', minify });
    if (!ay.success) { throw new AggregateError(ay.logs, 'Sound build failed'); }
    return result.outputs.reduce((sum, o) => sum + o.size, engine.length + built.texts.length + tables);
  }
  // The rules' tables beside the page's script (web/page-rules.ts), named by what is in them, so that a page reads none
  // but those it was built with. Their name is as long as what stood for it in the script, whose map is still true.
  private static async tables(out: string): Promise<number> {
    const page = join(out, 'mono.js'), script = await readFile(page, 'utf8');
    const text = await ScriptText.tables(script);
    const at = SiteBuild.tablesAt(new Bun.CryptoHasher('sha256').update(text).digest('hex'));
    await writeFile(join(out, at), text);
    await writeFile(page, script.replaceAll(SiteBuild.tablesAt(), at));
    return text.length;
  }
  private static tablesAt(hash = BuildStamp.placeholder): string {
    return `tables-${hash.slice(0, BuildStamp.placeholder.length)}.js`;
  }
  // The engine's script: run where it is a worker's (served, the worker loads it by its address); read in as a script
  // by a page from file://, it only names its body, which the page starts a worker from, and its texts (see
  // EngineClient).
  static worker(engine: string, texts: string): string {
    // Its body in parentheses, so that it is compiled once as the script is read, and the bundle's own wrapping
    // function taken off inside it: a function not in parentheses is only looked over then and parsed whole again when
    // it is called, and the bundle's own, within, was parsed whole a third time (the 22 MB read three times over: the
    // worker's start 1.40 s against 1.05 s, OR-1138).
    const body = SiteBuild.unwrapped(engine);
    return `self.kyrieEngine=(function(){${body}\n});self.kyrieEngine.texts=${JSON.stringify(texts)};`
      + 'if(typeof importScripts==="function"){self.kyrieEngine();}\n';
  }
  // The body of a script the bundler wrapped in a function called at once ((() => { ... })();), else the script.
  static unwrapped(script: string): string {
    return /^\(\(\)\s*=>\s*\{([\s\S]*)\}\)\(\);?\s*$/.exec(script)?.[1] ?? script;
  }
  // The commit built (CI's, else the checkout's), shown on the title page and in version.json.
  static commit(): string {
    const sha = Config.current.commit ?? Bun.spawnSync(['git', 'rev-parse', 'HEAD'], { cwd: this.root }).stdout.toString();
    return sha.trim().slice(0, 8) || 'local';
  }
  static async site(out: string, options: { fixtures?: boolean } = {}) {
    await rm(out, { recursive: true, force: true });
    await mkdir(out, { recursive: true });
    const size = await this.reader(out, true, options.fixtures ? ['test/fixtures'] : []);
    await this.page(out, '');
    // The site's front page is the door before any world's console (WorldDoor, OR-8598); the console is mono.html.
    await writeFile(join(out, 'index.html'), WorldDoor.html(WorldDoor.doors(Scenarios.worlds)));
    await this.health(out);
    await this.arenas(out);
    await this.hall(out);
    await this.pack(out);
    await this.beasts(out);
    await writeFile(join(out, '.nojekyll'), '');
    await writeFile(join(out, 'version.json'), `${JSON.stringify({ commit: this.commit(), built: new Date().toISOString() })}\n`);
    const handbooks = new Handbooks(this.root, CanonVocabulary.context(), CatalogContext.canon);
    await HandbookPublisher.html(handbooks, join(out, 'handbook'));
    await HandbookPublisher.encyclopedia(handbooks, join(out, 'encyclopedia'), true);
    return size;
  }
  // /health (health.html, web/reader/health-main.ts): the engine's own short walk and its census, beside the page,
  // opened by the owner or by Pages' smoke step (scripts/health-smoke.ts); nothing of it leaves the browser.
  static async health(out: string) {
    const result = await Bun.build({ entrypoints: [join(this.root, 'web/reader/health-main.ts')], target: 'browser',
      format: 'iife', outdir: out, naming: 'health.js', minify: true, plugins: SiteBuild.browser,
      define: { 'process.env.NODE_ENV': '"production"', KYRIE_COMMIT: JSON.stringify(SiteBuild.commit()),
        KYRIE_DEV: 'false' } });
    if (!result.success) { throw new AggregateError(result.logs, 'Health build failed'); }
    await cp(join(this.root, 'web/reader/health.html'), join(out, 'health.html'));
  }
  // The arenas behind the title's sword (web/arenas, OR-14119): a page and a script of their own, none of it loaded
  // with the title. The arenas are put beside them as the whole site is built (scripts/arenas/kept.ts); without them
  // the page says that there are none.
  static async arenas(out: string) {
    const from = join(this.root, 'web/arenas'), to = join(out, 'arenas');
    const result = await Bun.build({ entrypoints: [join(from, 'arenas-main.ts')], target: 'browser', format: 'iife',
      outdir: to, naming: 'arenas.js', minify: true });
    if (!result.success) { throw new AggregateError(result.logs, 'Arenas build failed'); }
    // What draws places made of solids is a script by itself, which is asked for by whoever comes near one.
    const solids = await Bun.build({ entrypoints: [join(this.root, 'web/solids/solids-main.ts')], target: 'browser',
      format: 'iife', outdir: to, naming: 'solids.js', minify: true });
    if (!solids.success) { throw new AggregateError(solids.logs, 'Solids build failed'); }
    for (const file of ['index.html', 'arenas.css']) { await cp(join(from, file), join(to, file)); }
  }
  // The plain hall beside them (web/arenas/hall, OR-13983): its page, which has none of the rules in it, and the rules
  // in a worker of their own, with no paintings and no world. minify: not where its parts are to be known by name.
  static async hall(out: string, minify = true) {
    const from = join(this.root, 'web/arenas/hall'), to = join(out, 'arenas/hall');
    BattleRoll.whole();
    const page = await Bun.build({ entrypoints: [join(from, 'hall-main.ts')], target: 'browser', format: 'iife',
      outdir: to, naming: 'hall.js', minify });
    const rules = await Bun.build({ entrypoints: [join(from, 'hall-worker.ts')], target: 'browser', format: 'iife',
      outdir: to, naming: 'hall-rules.js', minify, plugins: SiteBuild.engines,
      define: SiteBuild.ruled() });
    if (!page.success || !rules.success) { throw new AggregateError([...page.logs, ...rules.logs], 'Hall build failed'); }
    for (const file of ['index.html', 'hall.css']) { await cp(join(from, file), join(to, file)); }
    await cp(join(this.root, 'web/arenas/pack/pack.css'), join(out, 'arenas/pack/pack.css'));
  }
  // And what whoever plays there wears and carries (web/arenas/pack, OR-14294): a page, and the engine in a worker.
  static async pack(out: string) {
    const from = join(this.root, 'web/arenas/pack'), to = join(out, 'arenas/pack');
    BattleRoll.whole();
    const page = await Bun.build({ entrypoints: [join(from, 'pack-main.ts')], target: 'browser', format: 'iife',
      outdir: to, naming: 'pack.js', minify: true, define: { KYRIE_PACK: JSON.stringify(new PackTelling(HallPack.mage()).told) } });
    const rules = await Bun.build({ entrypoints: [join(from, 'pack-worker.ts')], target: 'browser', format: 'iife',
      outdir: to, naming: 'pack-rules.js', minify: true, plugins: SiteBuild.engines, define: SiteBuild.ruled() });
    if (!page.success || !rules.success) { throw new AggregateError([...page.logs, ...rules.logs], 'Pack build failed'); }
    for (const file of ['index.html', 'pack.css']) { await cp(join(from, file), join(to, file)); }
  }
  // And every beast and people in the round, to be looked through (web/arenas/beasts, OR-14320).
  static async beasts(out: string) {
    const from = join(this.root, 'web/arenas/beasts'), to = join(out, 'arenas/beasts');
    const page = await Bun.build({ entrypoints: [join(from, 'beasts-main.ts')], target: 'browser', format: 'iife',
      outdir: to, naming: 'beasts.js', minify: true,
      define: { KYRIE_CREATURES: JSON.stringify(await CreaturesTold.all(this.root)) } });
    if (!page.success) { throw new AggregateError(page.logs, 'Beasts build failed'); }
    for (const file of ['index.html', 'beasts.css']) { await cp(join(from, file), join(to, file)); }
  }
  // What a worker of the rules alone is built with.
  private static ruled(): Record<string, string> {
    return { 'process.env.NODE_ENV': '"production"', KYRIE_ABILITIES: JSON.stringify(JSON.stringify(CanonRuntime.arena())),
      KYRIE_ATLAS: JSON.stringify(BuiltAtlas.written()) };
  }
  // An author's preview: the reader unminified, with the campaign's directories, and a page that reloads itself when
  // the preview server says it has built again.
  static async preview(out: string, dirs: string[]) {
    await mkdir(out, { recursive: true });
    await this.reader(out, false, dirs);
    await this.page(out, '<script>(function(){var seen;setInterval(function(){fetch("__stamp").then(function(r){'
      + 'return r.text();}).then(function(t){if(seen&&t&&t!==seen){location.reload();}seen=t||seen;})'
      + '.catch(function(){});},1000);})();</script>');
  }
  // The author's page (scripts/author-serve.ts, OR-9994): the reader as the site has it, the console its front page,
  // and the books beside it, which the author's server builds again as their files change.
  static async author(out: string) {
    await mkdir(out, { recursive: true });
    await this.reader(out, true);
    await this.page(out, '');
  }
  // The page's stylesheets, in the order index.html links them: the foundations every phase shares (faces, colours,
  // type, surfaces, the shared controls); the lantern's ground, choices and books; the shell, title and creation; then
  // each composition of play; then the light the company carries, over all of them; last, the Spectrum's dress, which
  // stands apart from them all (OR-2222).
  static readonly sheets = ['foundations.css', 'reader.css', 'frame.css', 'stage.css', 'glance.css', 'world.css',
    'rest.css', 'talk.css', 'hero.css', 'serial.css', 'aside.css', 'fight.css', 'fight-card.css', 'fight-time.css', 'together.css', 'company-rows.css', 'book.css',
    'light.css', 'menu.css', 'row.css', 'creation.css', 'folio.css', 'sheet-menu.css', 'books.css',
    'scale.css', 'place.css', 'spectrum.css'];
  // The page, its title the game's name (src/presentation/identity.ts) and the given script before its end.
  private static async page(out: string, script: string) {
    const html = SiteBuild.dress(await readFile(join(this.root, 'web/reader/index.html'), 'utf8'))
      .replace(/<title>[^<]*<\/title>/, `<title>${Identity.spoken()}</title>`).replace('</body>', `${script}</body>`);
    for (const name of ['index.html', 'mono.html']) { await writeFile(join(out, name), html); }
    for (const sheet of SiteBuild.sheets) { await cp(join(this.root, 'web/reader', sheet), join(out, sheet)); }
    await cp(join(this.root, 'web/reader/fonts'), join(out, 'fonts'), { recursive: true });
    await cp(join(this.root, 'web/reader/paintings'), join(out, 'paintings'), { recursive: true });
  }
  // The page's first words: the early script in its head, ahead of every stylesheet (a script after a stylesheet waits
  // for it, and the body's parsing with it), and the studio's mark first in its body, so that the first frame painted
  // holds the mark (test/studio-first-frame-browser: with the script first in the body, the first frame had been the
  // dark alone, the mark a frame later; OR-2083).
  static dress(html: string): string {
    return html.replace('<title>', `${SiteBuild.early}<title>`).replace('<body>', `<body>${SiteBuild.mark()}`);
  }
  // The studio's mark in the page itself, drawn by its stylesheet from the first frame while the script is fetched and
  // read beneath it (the owner, 16 November: a blank screen, then a long wait, before the mark); the title takes it up
  // where it has got to (TitlePage.useBeat). Where it is not to be played, a few words of script put it away before
  // anything is painted, by the engine's own rule (OpeningPages.stabbed: seen already this session, less motion asked
  // for, automation), or where another name for the game or its studio is asked for (?name=, ?studio=:
  // the page draws the stab with it).
  static mark(): string {
    return renderToStaticMarkup(createElement(Ident.View, {}))
      .replace('<div class="ident"', '<div class="ident" id="pre-ident"');
  }
  // And the engine begun at once, at the page's first paint, beneath the mark (the owner, 28 November, evening: the
  // stab shown while there is "useful precomputation"; OR-2252): its worker had been begun only once the page's own
  // script was read, a second in (EngineClient takes up the one begun here). From a file, where a worker may not be
  // begun, nothing is begun, and the page reads the engine in as before.
  // A world of its own chosen at the door (?campaign=) is not this game: the stab is the studio's figure alone, without
  // this game's name about him or its cover (OR-8618: Tethys had opened under Westernesse's own).
  static readonly early = '<script>(function(){var q=location.search,a=/[?&]ident\\b/.test(q),seen=false;'
    + 'try{seen=sessionStorage.getItem("kyrie.ident")==="1";}catch(e){}'
    + `var play=(${OpeningPages.stabbed.toString()})({starting:true,seen:seen,asked:a,`
    + 'still:matchMedia("(prefers-reduced-motion: reduce)").matches,automation:!!navigator.webdriver});'
    + 'if(!play||/[?&](name|studio|trial)=/.test(q)){document.documentElement.className+=" no-pre-ident";}'
    + 'if(/[?&]campaign=/.test(q)){document.documentElement.className+=" own-world";}'
    + `try{var w=new Worker("${EngineClient.script}");w.onerror=function(){w.${EngineClient.failed}=true;};`
    + `window.${EngineClient.begun}=w;}catch(e){}})();</script>`;
  static async serve(out: string, request: Request): Promise<Response> {
    const path = resolve(out, new URL(request.url).pathname.replace(/^\/+/, '') || 'index.html');
    const file = Bun.file(path);
    return path.startsWith(out) && await file.exists() ? new Response(file) : new Response('Not found', { status: 404 });
  }
}

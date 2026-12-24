import { existsSync, watch, type FSWatcher } from 'node:fs';
import { mkdir, mkdtemp, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { AtomicFile } from './atomic-file';
import { LookbookRows } from './lookbook-rows';
import { LookbookSite } from './lookbook-site';
import { SiteBuild } from './site-build';

// The lookbook kept live while a page is being designed (`bin/kyrie lookbook --watch [--port 8090]`; the owner, 28
// December: "it would be nice to have a hot-reloadable lookbook!", OR-11137): served from the checkout, its
// stylesheets the files themselves. A stylesheet saved is taken up where it is, nothing reloaded; a component saved is
// built again and the frames drawn again, the page itself and where it is scrolled to left as they are. The rows are
// those kept (web/lookbook/rows.generated.json), made first where the checkout has none yet; `bin/kyrie lookbook` makes
// them again from the engine.
export type Saved = 'css' | 'page';
export class LookbookWatch {
  static readonly port = 8090;
  private readonly told = new Set<ReadableStreamDefaultController<string>>();
  private pending?: ReturnType<typeof setTimeout>;
  private constructor(private readonly site: string, private readonly build: (out: string) => Promise<void>) {}
  static async main(args: string[]): Promise<void> {
    const live = await LookbookWatch.of(), at = args.indexOf('--port');
    const server = Bun.serve({ port: at >= 0 ? Number(args[at + 1]) : LookbookWatch.port, idleTimeout: 0,
      fetch: live.respond.bind(live) });
    live.watch();
    console.log(`The lookbook, live: http://localhost:${server.port}/lookbook/index.html`);
  }
  // Its small site: the game's faces, paintings and stylesheets linked to, never copied, and the lookbook built.
  static async of(build: (out: string) => Promise<void> = LookbookWatch.built): Promise<LookbookWatch> {
    const site = await mkdtemp(join(tmpdir(), 'kyrie-lookbook-live-')), out = join(site, 'lookbook');
    await mkdir(out);
    for (const file of [...SiteBuild.sheets, 'fonts', 'paintings']) {
      await symlink(join(SiteBuild.root, 'web/reader', file), join(site, file));
    }
    await symlink(join(SiteBuild.root, 'web/lookbook/lookbook.css'), join(out, 'lookbook.css'));
    await LookbookSite.pages(out);
    await build(out);
    return new LookbookWatch(site, build);
  }
  // Its frames' script, with the rows made first where the checkout has none kept.
  private static async built(out: string): Promise<void> {
    const rows = join(SiteBuild.root, LookbookRows.file);
    if (!existsSync(rows)) { await AtomicFile.write(rows, LookbookRows.text(await LookbookRows.make())); }
    await LookbookSite.bundle(out);
  }
  // What a file saved asks of the page: its styles taken up, or its frames drawn again; nothing for any other.
  static saved(file: string): Saved | undefined {
    return /\.css$/.test(file) ? 'css' : /\.tsx?$/.test(file) ? 'page' : undefined;
  }
  watch(): FSWatcher[] {
    return ['web', 'src'].map(dir => watch(join(SiteBuild.root, dir), { recursive: true }, (_event, file) => {
      const what = file && LookbookWatch.saved(file);
      if (!what) { return; }
      clearTimeout(this.pending);
      this.pending = setTimeout(() => { void this.take(what, file); }, 80);
    }));
  }
  // A component that does not build is said here, and the page keeps the last one that did.
  async take(what: Saved, file: string): Promise<void> {
    const started = performance.now();
    if (what === 'page') {
      try { await this.build(join(this.site, 'lookbook')); } catch (error) {
        console.log(`${file}: not built; the page keeps the last build. ${String(error)}`);
        return;
      }
    }
    this.tell(what);
    console.log(`${file}: ${what === 'css' ? 'styles' : 'frames'} taken up in ${Math.round(performance.now() - started)} ms`);
  }
  async respond(request: Request): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname === '/__live') { return this.stream(); }
    const file = Bun.file(join(this.site, pathname.endsWith('/') ? `${pathname}index.html` : pathname));
    if (!await file.exists()) { return new Response('Not found', { status: 404 }); }
    return pathname.endsWith('.html') ? new Response(`${await file.text()}${LookbookWatch.listening}`,
      { headers: { 'content-type': 'text/html' } }) : new Response(file, { headers: { 'cache-control': 'no-store' } });
  }
  private stream(): Response {
    return new Response(new ReadableStream<string>({ start: this.told.add.bind(this.told) as never }),
      { headers: { 'content-type': 'text/event-stream', 'cache-control': 'no-store' } });
  }
  // A page gone is let go the first time it cannot be told.
  private tell(what: Saved) {
    for (const page of this.told) {
      try { page.enqueue(`data: ${what}\n\n`); } catch { this.told.delete(page); }
    }
  }
  // The outermost page alone listens, for the frames in it too.
  static readonly listening = `<script>(function(){if(self!==top){return;}
function frames(){return [].slice.call(document.querySelectorAll("iframe"));}
function dress(d){if(!d){return;}[].forEach.call(d.querySelectorAll('link[rel="stylesheet"]'),function(l){
var next=l.cloneNode();next.href=l.href.split("?")[0]+"?"+Date.now();next.onload=function(){l.remove();};l.after(next);});}
new EventSource("/__live").onmessage=function(e){
if(e.data==="css"){dress(document);frames().forEach(function(f){dress(f.contentDocument);});return;}
if(!frames().length){location.reload();return;}
frames().forEach(function(f){if(f.contentWindow){f.contentWindow.location.reload();}});};})();</script>`;
}

#!/usr/bin/env bun
// The author's own server (`bun run author`, OR-9994, the owner's rope-works, 24 December): the page as the site has
// it, served on this machine alone, with the encyclopedia's way to the line each entry is read from, and the books
// built again as their files change.
//   - It builds the reader and the books once, then serves them at http://localhost:<port>/ (PORT, else 8080).
//   - It tells the page where the checkout is (/__author: its path, and the WSL distribution it is in, read here at
//     run time, never written into the site); Options then offers Sources, and each entry of the books its source.
//   - On a change to a file the books read (data/: .json, .kyr, .mercy, .scene, .kyrt) it builds the books again in a
//     process of its own, so that every record is read afresh, and says so (/__stamp); the open book reads itself
//     again where it stands. The engine (a life's making, play) is built once: a change to it wants a restart.
import '../src/boot/preload';
import { watch, type FSWatcher } from 'node:fs';
import { join, resolve } from 'node:path';
import { SiteBuild } from '../src/cli/site-build';

export class AuthorServe {
  static readonly watched = /\.(json|kyr|mercy|scene|kyrt)$/;
  private stamp = String(Date.now());
  private pending?: ReturnType<typeof setTimeout>;
  private building?: Promise<void>;
  private again = false;
  constructor(readonly out: string, readonly root = SiteBuild.root) {}
  // Where the checkout is, as the page is told it.
  get told(): { root: string; distro?: string } {
    const distro = process.env.WSL_DISTRO_NAME;
    return { root: this.root, ...distro ? { distro } : {} };
  }
  respond(request: Request): Response | Promise<Response> {
    const path = new URL(request.url).pathname;
    if (path === '/__author') { return Response.json(this.told, { headers: { 'cache-control': 'no-store' } }); }
    if (path === '/__stamp') { return new Response(this.stamp, { headers: { 'cache-control': 'no-store' } }); }
    return SiteBuild.serve(this.out, request);
  }
  // The books built again, in a process of their own; its time said, and the stamp moved once they are written.
  async books(why = 'start'): Promise<number> {
    const started = performance.now();
    const made = Bun.spawn(['bun', join(this.root, 'scripts/author-books.ts'), this.out],
      { cwd: this.root, stdout: 'inherit', stderr: 'inherit' });
    const code = await made.exited, ms = Math.round(performance.now() - started);
    if (code) { console.log(`The books did not build (${why}); the page keeps the last.`); return ms; }
    this.stamp = String(Date.now());
    console.log(`Books rebuilt in ${ms} ms (${why}).`);
    return ms;
  }
  // A change, gathered for a moment, then the books built; one build at a time, another after it if asked meanwhile.
  changed(file: string) {
    clearTimeout(this.pending);
    this.pending = setTimeout(() => { void this.rebuild(file); }, 100);
  }
  private async rebuild(file: string) {
    if (this.building) { this.again = true; return; }
    this.building = this.books(file).then(() => undefined);
    await this.building;
    this.building = undefined;
    if (this.again) { this.again = false; await this.rebuild(file); }
  }
  watch(): FSWatcher {
    return watch(join(this.root, 'data'), { recursive: true }, (_event, file) => {
      if (file && AuthorServe.watched.test(file)) { this.changed(`data/${file}`); }
    });
  }
  // The stamp the page watches: moved each time the books are written again.
  get now(): string { return this.stamp; }
  static async main() {
    const out = resolve(SiteBuild.root, process.env.KYRIE_AUTHOR_DIR ?? 'out/author');
    const port = Number(process.env.PORT ?? 8080), serve = new AuthorServe(out);
    const started = performance.now();
    if (!process.argv.includes('--books')) { await SiteBuild.author(out); }
    await serve.books();
    console.log(`Built in ${Math.round(performance.now() - started)} ms.`);
    Bun.serve({ hostname: '127.0.0.1', port, fetch: serve.respond.bind(serve) });
    serve.watch();
    console.log(`Authoring at http://localhost:${port}/ — Options › Sources: Shown; then each entry of the books opens `
      + 'its line in the editor. Save a record under data/ and the open book reads it again.');
  }
}

if (import.meta.main) { await AuthorServe.main(); }

/// <reference lib="dom" />
// Contact sheets of the lookbook (OR-543): the lookbook built into a small site of its own (the game's stylesheets,
// faces and paintings beside it, as the published site has them), served, and pictured at a desk's 1280×800 and a
// phone's 390×844, a screen at a time from its top to its foot (a whole-page capture does not draw the specimens'
// frames: each is a page of its own), so that every frame and element in it is looked at as it is drawn.
//   bun scripts/contact-sheet-lookbook.ts [--out dir] [--sizes 1280x800,390x844] [--pages colours.html]
// Needs a Playwright Chromium (KYRIE_CHROMIUM may name it) and, on this machine, LD_LIBRARY_PATH for NSS.
import '../src/boot/preload';
import { cp, mkdir, mkdtemp, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { SiteBuild } from '../src/cli/site-build';
import { LookbookSite } from '../src/cli/lookbook-site';
import { FeatureMapPage } from './feature-map-page';
import { MonoBrowser } from '../test/support/mono-browser';

export class LookbookSheets {
  static option(args: string[], name: string, fallback: string): string {
    const at = args.indexOf(`--${name}`);
    return at >= 0 && args[at + 1] ? args[at + 1]! : fallback;
  }
  // The lookbook and what it stands on: the site's stylesheets, faces and paintings, as the site has them.
  static async site(): Promise<string> {
    const site = await mkdtemp(join(tmpdir(), 'kyrie-lookbook-'));
    for (const sheet of SiteBuild.sheets) { await cp(join(SiteBuild.root, 'web/reader', sheet), join(site, sheet)); }
    for (const dir of ['fonts', 'paintings']) { await symlink(join(SiteBuild.root, 'web/reader', dir), join(site, dir)); }
    await LookbookSite.site(join(site, 'lookbook'));
    await writeFile(join(site, 'lookbook/feature-map.html'), FeatureMapPage.html());
    return site;
  }
  static async main(args: string[]): Promise<number> {
    const out = resolve(LookbookSheets.option(args, 'out', 'out/lookbook-sheets'));
    const sizes = LookbookSheets.option(args, 'sizes', '1280x800,390x844').split(',').map(s => s.split('x').map(Number));
    const pages = LookbookSheets.option(args, 'pages', 'index.html,colours.html,feature-map.html').split(',');
    await mkdir(out, { recursive: true });
    const site = await LookbookSheets.site();
    const server = Bun.serve({ port: 0, fetch: LookbookSheets.serve.bind(LookbookSheets, site) });
    const browser = await MonoBrowser.launch(MonoBrowser.pictures), shots: string[] = [], said: string[] = [];
    try {
      for (const [width, height] of sizes) {
        for (const page of pages) {
          shots.push(...await LookbookSheets.walk(browser, { url: `http://localhost:${server.port}/lookbook/${page}`,
            width: width!, height: height!, out, name: `${page.replace('.html', '')}-${width}`, said }));
        }
      }
    } finally { await browser.close(); void server.stop(); }
    await writeFile(join(out, 'index.html'), `<!doctype html><meta charset="utf-8"><title>The lookbook's sheets</title>`
      + `${shots.map(s => `<p>${s}</p><img src="${s}" style="max-width:100%">`).join('\n')}\n`);
    console.log(`${shots.length} screens in ${out}${said.length ? `\n${[...new Set(said)].join('\n')}` : ''}`);
    return 0;
  }
  // A page from its top to its foot, a screen at a time, each screen's frames drawn before it is pictured.
  static async walk(browser: Awaited<ReturnType<typeof MonoBrowser.launch>>, at: { url: string; width: number;
    height: number; out: string; name: string; said: string[] }): Promise<string[]> {
    const page = await browser.newPage({ viewport: { width: at.width, height: at.height } });
    page.on('pageerror', e => at.said.push(`${at.name}: ${e.message}`));
    page.on('response', r => { if (r.status() >= 400) { at.said.push(`${at.name}: ${r.status()} ${r.url()}`); } });
    await page.goto(at.url, { waitUntil: 'domcontentloaded', timeout: 120000 });
    const tall = await page.evaluate(() => document.documentElement.scrollHeight), shots: string[] = [];
    for (let y = 0, n = 0; y < tall; y += at.height, n++) {
      await page.evaluate(to => window.scrollTo(0, to), y);
      await page.waitForTimeout(1800);
      const file = `${at.name}-${String(n).padStart(2, '0')}.png`;
      await page.screenshot({ path: join(at.out, file) });
      shots.push(file);
    }
    await page.close();
    return shots;
  }
  static async serve(site: string, request: Request): Promise<Response> {
    const path = new URL(request.url).pathname, file = Bun.file(join(site, path.endsWith('/') ? `${path}index.html` : path));
    return await file.exists() ? new Response(file) : new Response('Not found', { status: 404 });
  }
}
if (import.meta.main) { process.exit(await LookbookSheets.main(process.argv.slice(2))); }

/// <reference lib="dom" />
// The first five seconds (the owner's play, 30 November, night: "We need to think very carefully about the first 5s of
// the experience"): the page loaded cold, the studio's stab asked for (?ident, as automation is otherwise never shown
// it), a frame every half second from the first, in both clients, at each size; one strip a client a size, composed
// on a dark table with each frame's time under it.
//   bun scripts/contact-sheet-first.ts [--out dir] [--sizes 1366x650,390x844] [--every 500] [--until 5500] [--query '']
//     [--renders painted,spectrum] [--seen] (the stab seen this session: the title coming up)
import '../src/boot/preload';
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from '../test/support/mono-browser';

export class SheetFirst {
  static option(args: string[], name: string, fallback: string): string {
    const at = args.indexOf(`--${name}`);
    return at >= 0 && args[at + 1] ? args[at + 1]! : fallback;
  }
  static async main(args: string[]): Promise<number> {
    const out = resolve(SheetFirst.option(args, 'out', 'contact-sheets-first'));
    const sizes = SheetFirst.option(args, 'sizes', '1366x650,390x844').split(',');
    const every = Number(SheetFirst.option(args, 'every', '500')), until = Number(SheetFirst.option(args, 'until', '5500'));
    const extra = SheetFirst.option(args, 'query', ''), seen = args.includes('--seen');
    const renders = SheetFirst.option(args, 'renders', 'painted,spectrum').split(',');
    await mkdir(out, { recursive: true });
    const site = await mkdtemp(join(tmpdir(), 'kyrie-first-site-'));
    await SiteBuild.site(site, {});
    const browser = await MonoBrowser.launch();
    try {
      for (const size of sizes) {
        const [width, height] = size.split('x').map(n => parseInt(n, 10)) as [number, number];
        for (const render of renders) {
          const page = await browser.newPage({ viewport: { width, height } });
          const frames: { at: number; file: string }[] = [];
          // --seen: as a player who saw the stab already this session, the title coming up (not automation's at once).
          if (seen) {
            await page.addInitScript(SheetFirst.seen);
          }
          await page.goto(`file://${join(site, 'mono.html')}?render=${render}${seen ? '' : '&ident'}${extra}`,
            { waitUntil: 'commit' });
          const began = Date.now();
          for (let at = 0; at <= until; at += every) {
            const wait = began + at - Date.now();
            if (wait > 0) { await page.waitForTimeout(wait); }
            const file = `${seen ? 'seen-' : ''}${render}-${size}-${String(at).padStart(5, '0')}.png`;
            await page.screenshot({ path: join(out, file) });
            frames.push({ at: Date.now() - began, file });
          }
          await page.close();
          await SheetFirst.strip(browser, { out, name: `strip-${seen ? 'seen-' : ''}${render}-${size}`, frames, width,
            height });
        }
      }
    } finally { await browser.close(); }
    console.log(out);
    return 0;
  }
  // The frames side by side, a few to a line, each its time under it.
  // As a player who saw the stab this session and is no automation: the title coming up, not automation's at once.
  static readonly seen = 'Object.defineProperty(navigator, "webdriver", { get: function () { return false; } });'
    + 'try { sessionStorage.setItem("kyrie.ident", "1"); } catch (e) { /* file:// */ }';
  static async strip(browser: Awaited<ReturnType<typeof MonoBrowser.launch>>, at: { out: string; name: string;
    frames: { at: number; file: string }[]; width: number; height: number }) {
    const { out, name, frames, width, height } = at;
    const per = width > height ? 4 : 6, w = width > height ? 420 : 200, h = Math.round(w * height / width);
    const cells = frames.map(f => `<figure><img src="${f.file}" width="${w}" height="${h}"><figcaption>${(f.at / 1000)
      .toFixed(1)} s</figcaption></figure>`).join('');
    const html = `<!doctype html><style>body{margin:0;padding:16px;background:#1b1c20;color:#ccc;font:12px sans-serif;
      display:grid;grid-template-columns:repeat(${per},${w}px);gap:10px}figure{margin:0}img{display:block;
      outline:1px solid #333}</style>${cells}`;
    await writeFile(join(out, `${name}.html`), html);
    const page = await browser.newPage({ viewport: { width: per * (w + 10) + 32, height: 400 } });
    await page.goto(`file://${join(out, `${name}.html`)}`);
    await page.screenshot({ path: join(out, `${name}.png`), fullPage: true });
    await page.close();
  }
}
if (import.meta.main) { process.exit(await SheetFirst.main(process.argv.slice(2))); }

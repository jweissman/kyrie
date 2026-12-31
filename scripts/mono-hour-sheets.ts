/// <reference lib="dom" />
// Contact sheets of the painted page's first minutes (test/support/mono-hour: the title, New Game, the opening, the
// first scene and a score of turns on), at a desk's size and a phone's, for looking at what each screen says at once
// (the owner, 29 November: "a screen shouldn't give you that much at once"). One PNG a page a size and a captioned
// sheet of each size (SheetCompose).
// --site: a site built already (another tree's, for the sheets before), else this tree's. --turns: how many on.
// Each page's rows outside the window are printed (MonoHour's census).
//   bun scripts/mono-hour-sheets.ts [--out dir] [--site dir] [--turns 18] [--sizes 1280x800,390x844,1366x650,1536x730]
// Needs a Playwright Chromium (KYRIE_CHROMIUM may name it) and, on this machine, LD_LIBRARY_PATH for NSS.
import '../src/boot/preload';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from '../test/support/mono-browser';
import { MonoHour } from '../test/support/mono-hour';
import type { SheetShot } from './contact-sheet-camera';
import { SheetCompose } from './contact-sheet-compose';

class MonoHourSheets {
  static readonly sizes = ['1280x800', '390x844', '1366x650', '1536x730'];
  static option(args: string[], name: string): string | undefined {
    const at = args.indexOf(`--${name}`);
    return at >= 0 ? args[at + 1] : undefined;
  }
  static async main(args: string[]): Promise<void> {
    const out = resolve(this.option(args, 'out') ?? 'mono-hour-sheets'), built = this.option(args, 'site');
    const turns = Number(this.option(args, 'turns') ?? 18), sizes = this.option(args, 'sizes')?.split(',') ?? this.sizes;
    await rm(out, { recursive: true, force: true });
    const site = built ? resolve(built) : await mkdtemp(join(tmpdir(), 'kyrie-mono-hour-sheets-'));
    if (!built) { await SiteBuild.site(site, {}); }
    const browser = await MonoBrowser.launch(), shots: SheetShot[] = [];
    try {
      for (const size of sizes) {
        const [width, height] = size.split('x').map(Number) as [number, number];
        await mkdir(join(out, size), { recursive: true });
        const { page } = await MonoBrowser.page(browser, { width, height }, { site, query: '?client=mono&opening' });
        const hour = new MonoHour(page, async at => {
          const n = shots.filter(s => s.size === size).length, name = at.replace(/[^a-z0-9]+/gi, '-').toLowerCase();
          const file = `${size}/${String(n).padStart(2, '0')}-${name}.png`;
          await page.screenshot({ path: join(out, file) });
          shots.push({ size, n, name, file, caption: at, walk: 'mono-hour' });
        });
        await hour.begin();
        await hour.play(turns);
        for (const p of hour.pages.filter(x => x.outside.length)) { console.log(`${size} ${p.at}: outside ${p.outside.join('; ')}`); }
        await page.close();
      }
      await SheetCompose.write(browser, out, { sizes, shots, misses: [],
        meta: `The painted page, ${new Date().toISOString().slice(0, 16)}: its first minutes, the title and ${turns} turns on` });
    } finally { await browser.close(); if (!built) { await rm(site, { recursive: true, force: true }); } }
    console.log(`${shots.length} pictures in ${out}`);
  }
}
await MonoHourSheets.main(process.argv.slice(2));

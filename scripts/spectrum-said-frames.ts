/// <reference lib="dom" />
// Frame sequences of what the Spectrum says before it is pressed (the owner's play of the Spectrum, 29 November;
// OR-3054 to OR-3056), at 1280 and 390, for looking at before and after: the studio's stab as the page comes
// (stab-NN, every 120 ms), each step of making a life (step-NN: the calling's figures among them), and a held row
// pressed and held to its taking (hold-NN, every 80 ms). --site: a site built already (main's, for the frames before),
// else this tree's.
//   bun scripts/spectrum-said-frames.ts [--out dir] [--site dir]
// Needs a Playwright Chromium (KYRIE_CHROMIUM may name it) and, on this machine, LD_LIBRARY_PATH for NSS.
import '../src/boot/preload';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import type { Browser, Page } from 'playwright-core';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from '../test/support/mono-browser';

class SaidFrames {
  static readonly sizes = ['1280x800', '390x844'];
  static option(args: string[], name: string): string | undefined {
    const at = args.indexOf(`--${name}`);
    return at >= 0 ? args[at + 1] : undefined;
  }
  static async main(args: string[]): Promise<void> {
    const out = resolve(SaidFrames.option(args, 'out') ?? 'spectrum-said-frames'), given = SaidFrames.option(args, 'site');
    await rm(out, { recursive: true, force: true });
    const site = given ? resolve(given) : await mkdtemp(join(tmpdir(), 'kyrie-spectrum-said-'));
    if (!given) { await SiteBuild.site(site, {}); }
    const browser = await MonoBrowser.launch(['--allow-file-access-from-files']);
    try {
      for (const size of SaidFrames.sizes) { await SaidFrames.walk(browser, { site, size, out }); }
    } finally { await browser.close(); if (!given) { await rm(site, { recursive: true, force: true }); } }
    console.log(`frames in ${out}`);
  }
  static async walk(browser: Browser, at: { site: string; size: string; out: string }) {
    const [width, height] = at.size.split('x').map(Number) as [number, number], phone = width < 600;
    const dir = join(at.out, at.size);
    await mkdir(dir, { recursive: true });
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: phone ? 3 : 1,
      hasTouch: phone });
    const shot = SaidFrames.shot.bind(undefined, page, dir);
    await page.goto(`file://${join(at.site, 'mono.html')}?render=spectrum&opening`);
    for (let i = 0; i < 34; i++) { await shot(`stab-${String(i).padStart(2, '0')}`); await page.waitForTimeout(120); }
    await page.waitForSelector('.zx [data-row="begin"]', { timeout: 120000 });
    await shot('title');
    await page.goto(`file://${join(at.site, 'mono.html')}?render=spectrum&opening&world=s0`);
    let held = false;
    for (let i = 0; i < 14; i++) {
      await page.waitForSelector('.zx .zx-row', { timeout: 120000 });
      await page.waitForTimeout(700);
      await shot(`step-${String(i).padStart(2, '0')}`);
      if (await page.locator('.zx-row[data-row="set-out"]').count()) { break; }
      const hold = await page.locator('.zx-row[data-n="1"][data-press="hold"]').count();
      if (hold && !held) { held = true; await SaidFrames.hold(page, dir); } else {
        await page.keyboard.press('1');
        if (hold) { await page.waitForTimeout(300); await page.keyboard.press('1'); }
      }
      await page.waitForTimeout(800);
    }
    await page.close();
  }
  static async shot(page: Page, dir: string, name: string) {
    await page.screenshot({ path: join(dir, `${name}.png`) }).catch(() => undefined);
  }
  // The first held row pressed and held to its taking, a frame every 80 ms.
  static async hold(page: Page, dir: string) {
    const box = await page.locator('.zx-row[data-n="1"]').first().boundingBox();
    if (!box) { return; }
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.screenshot({ path: join(dir, 'hold-00.png') });
    await page.mouse.down();
    for (let i = 1; i < 12; i++) {
      await page.waitForTimeout(80);
      await page.screenshot({ path: join(dir, `hold-${String(i).padStart(2, '0')}.png`) });
    }
    await page.mouse.up();
    await page.screenshot({ path: join(dir, 'hold-12.png') });
  }
}
await SaidFrames.main(process.argv.slice(2));

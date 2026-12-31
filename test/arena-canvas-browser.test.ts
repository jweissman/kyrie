import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';

// The arena page's canvas has one point for each of the screen's (OR-14119), so that a line it draws one point wide is
// one point wide on the screen, and no greyer than it was drawn. At 125 and 150 in a hundred it had been smeared. The
// scale is the display's own, by Chromium's switch: a page only told of one says nothing true of its canvas's points.
describe.skipIf(!process.env.KYRIE_BROWSER || process.env.KYRIE_ENGINE === 'webkit')('the arena page\'s canvas', () => {
  let site = '';
  beforeAll(async () => {
    site = await mkdtemp(join(tmpdir(), 'kyrie-arena-'));
    await SiteBuild.arenas(site);
  }, 120000);
  afterAll(() => rm(site, { recursive: true, force: true }));
  test.each([1, 1.25, 1.5, 2])('is drawn point for point on a screen scaled by %d', async scale => {
    const browser = await MonoBrowser.launch([`--force-device-scale-factor=${scale}`, '--window-size=1283,801']);
    const page = await (await browser.newContext({ viewport: null })).newPage();
    await page.goto(`file://${join(site, 'arenas/index.html')}`);
    await page.waitForFunction(() => document.querySelector('canvas')!.width > 1000);
    const [wide, tall] = await page.evaluate(async () => {
      // Every other column white, and nothing over them; then what is seen of it, once it has been.
      const canvas = document.querySelector('canvas')!, on = canvas.getContext('2d')!;
      for (const e of document.querySelectorAll('.arena-choice, .arena-card, .arena-away')) { e.remove(); }
      on.fillStyle = '#000';
      on.fillRect(0, 0, canvas.width, canvas.height);
      on.fillStyle = '#fff';
      for (let x = 0; x < canvas.width; x += 2) { on.fillRect(x, 0, 1, canvas.height); }
      await new Promise(r => { requestAnimationFrame(() => { requestAnimationFrame(r); }); });
      return [canvas.width, canvas.height];
    });
    const seen = (await page.screenshot()).toString('base64');
    const [across, down, grey] = await page.evaluate(async png => {
      const image = new Image();
      image.src = `data:image/png;base64,${png}`;
      await image.decode();
      const on = Object.assign(document.createElement('canvas'), { width: image.width, height: 1 }).getContext('2d')!;
      on.drawImage(image, 0, -400);
      const row = on.getImageData(0, 0, image.width, 1).data;
      const line = Array.from({ length: image.width - 4 }, (_, x) => row[(x + 2) * 4]!);
      return [image.width, image.height, line.filter(n => n > 8 && n < 247).length] as const;
    }, seen);
    // As many each way as the screen shows, to the one that a picture of a part of a point is rounded by.
    expect([wide, Math.abs(tall! - down) <= 1, grey]).toEqual([across, true, 0]);
    await browser.close();
  }, 60000);
});

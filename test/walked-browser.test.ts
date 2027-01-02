import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Browser, Page } from 'playwright-core';
import { ArenasKept } from '../scripts/arenas/kept';
import { LightNet } from '../scripts/light-net';
import { SolidLights } from '../scripts/solid-lights';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';

// A life walked at the Salt Quay, in the page as it is built (OR-14352): what is seen of the floor is read from the
// picture itself, since every word of it had been there over a floor that was black (1 January). KYRIE_SITE names one
// already built; without it a site is built here with the quay's two storeys drawn in it, as no lane has another.
describe.skipIf(!process.env.KYRIE_BROWSER || process.env.KYRIE_ENGINE === 'webkit')('a life that is walked', () => {
  let browser: Browser, page: Page, built = '';
  const shows = async (what: string) => page.waitForFunction(w =>
    document.documentElement.getAttribute('data-walked') === w, what, { timeout: 120000 });
  const floor = () => page.frames().find(f => f.url().includes('arenas/'))!;
  // How much of the middle of the picture is no darker than stone by lamplight.
  const lit = async () => {
    const png = (await page.screenshot({ timeout: 120000 })).toString('base64');
    return page.evaluate(async data => {
      const image = new Image();
      image.src = `data:image/png;base64,${data}`;
      await image.decode();
      const { width, height } = image, on = Object.assign(document.createElement('canvas'), { width, height })
        .getContext('2d')!;
      on.drawImage(image, 0, 0);
      const { data: seen } = on.getImageData(width / 4, height / 4, width / 2, height / 2);
      let many = 0;
      for (let i = 0; i < seen.length; i += 4) { many += Number(seen[i]! + seen[i + 1]! + seen[i + 2]! > 120); }
      return many * 4 / seen.length;
    }, png);
  };
  // And is still, a while after: what was seen last may stand a moment before it goes dark.
  const lights = async () => {
    for (let i = 0; i < 40 && await lit() < 0.3; i++) { await page.waitForTimeout(1000); }
    await page.waitForTimeout(3000);
    return await lit() > 0.3;
  };
  const quay = async () => {
    built = await mkdtemp(join(tmpdir(), 'kyrie-walked-'));
    await SiteBuild.site(built, {});
    const shown = [...ArenasKept.shown.filter(a => a.kind.startsWith('harbour-bay')),
      ...['wending-cross', 'wending-cross-above'].map(kind => ({ kind, key: 'one' }))];
    await ArenasKept.put(built, shown);
    await LightNet.put(built);
    await SolidLights.put(built, shown);
    return built;
  };
  beforeAll(async () => {
    const site = process.env.KYRIE_SITE ?? await quay();
    browser = await MonoBrowser.launch([...MonoBrowser.pictures, '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader']);
    ({ page } = await MonoBrowser.page(browser, { width: 640, height: 400 },
      { query: '?walked&campaign=data/campaigns/gosses-company.campaign.json&standing=aristocrat', site }));
    await shows('floor');
  }, 400000);
  afterAll(async () => {
    await browser?.close();
    if (built) { await rm(built, { recursive: true, force: true }); }
  });
  test('has the quay to be seen, and whoever is near as one comes ashore', async () => {
    expect(await lights()).toBe(true);
    await floor().waitForFunction(() => document.querySelector('.arena-card h1')?.textContent === 'Ebba Garrow');
  }, 120000);
  test('is spoken with over the quay, and Escape gives that back and leaves nothing', async () => {
    await page.keyboard.press('e');
    await shows('talk');
    await page.keyboard.press('Escape');
    await shows('floor');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(500);
    await shows('floor');
    expect(await lights()).toBe(true);
  }, 120000);
  test('is spoken with by a press of the word on her card, as by E (OR-14402)', async () => {
    await floor().locator('.arena-use', { hasText: 'Speak' }).click();
    await shows('talk');
    await page.keyboard.press('Escape');
    await shows('floor');
  }, 120000);
  test('goes by the lane to a page, and the quay is seen again on coming back, from the end they come in by', async () => {
    await page.keyboard.down('a');
    await shows('page');
    await page.keyboard.up('a');
    await page.getByText('To the Salt Quay').first().click();
    await shows('floor');
    expect(await lights()).toBe(true);
  }, 240000);
  // Of the village, whose life begins on its green: the mill is a part of that arena and another place of the life.
  test('is at the mill once the mill is walked into, and the view has gone along though they set off before it', async () => {
    const { page: village } = await MonoBrowser.page(browser, { width: 640, height: 400 },
      { query: '?walked&campaign=data/campaigns/gosses-company.campaign.json&standing=commoner',
        site: process.env.KYRIE_SITE ?? built });
    interface Walks { kyrieArenasPage?: { go(): void; play?: { to(at: readonly number[]): boolean };
      shown?: { things?: readonly { id: string }[] }; view: { lens: { at: readonly number[] } } } }
    await village.waitForFunction(() => document.documentElement.getAttribute('data-walked') === 'floor', null,
      { timeout: 120000 });
    const green = village.frames().find(f => f.url().includes('arenas/'))!;
    await green.waitForFunction(() => (window as Walks).kyrieArenasPage?.play, null, { timeout: 60000 });
    await green.evaluate(() => {
      const { kyrieArenasPage: on } = window as Walks;
      on!.play!.to([43.9, 14.5]); on!.go();
    });
    await green.waitForFunction(() => {
      const { shown, view } = (window as Walks).kyrieArenasPage!, [x, y] = view.lens.at;
      return shown?.things?.some(t => t.id === 'mill_wheel') && Math.hypot(x! - 43.9, y! - 14.5) < 4;
    }, null, { timeout: 120000 });
    await village.close();
  }, 300000);
});

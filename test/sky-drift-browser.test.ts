/// <reference lib="dom" />
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Page } from 'playwright-core';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';
import { MonoDriver } from './support/mono-driver';
import { SkyDrift } from '../web/reader/creation/sky-drift';

// The sky floats, as a frame sequence (the owner's play, 29 November: "it should pleasantly float you between
// constellations, not whip you between viewports"; OR-2511; its constants are test/features/interface/sky-drift's).
// On the sign's step at a desk's size, the sky drawn up to one sign and then to another: the lens's transform read at
// every frame. It moves for the drift's time, a little more or less as frames fall, every frame further on and never
// past where it goes, slow at both ends; for one who asks for less motion it never stands between the two, the view
// out of sight while it changes.
class Drift {
  static async sign(page: Page) {
    await page.waitForSelector('[data-mode="create"]', { timeout: 120000 });
    for (let n = 0; n < 10 && await page.getAttribute('.creation', 'data-page') !== 'sign'; n++) {
      const where = await page.getAttribute('.creation', 'data-page');
      await MonoDriver.enter(page, '[data-option]:not([data-option="more"]):not(:disabled) >> nth=0');
      await page.waitForFunction(p => document.querySelector('.creation')?.getAttribute('data-page') !== p, where,
        { timeout: 5000 });
    }
    expect(await page.getAttribute('.creation', 'data-page')).toBe('sign');
  }
  // Drawn up to the nth sign's row by resting the hand on it, then read frame by frame for a while: each frame's time,
  // where the view's middle stands across the sky, and whether the view is out of sight.
  static async to(page: Page, n: number, ms: number) {
    const row = page.locator('.composed-rows [data-option]').nth(n), box = (await row.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 4 });
    return page.evaluate(long => new Promise<{ t: number; x: number; scale: number; out: boolean }[]>(done => {
      const frames: { t: number; x: number; scale: number; out: boolean }[] = [], t0 = performance.now();
      const read = (t: number) => {
        const m = new DOMMatrix(getComputedStyle(document.querySelector('.obs-lens')!).transform);
        const el = document.querySelector<SVGSVGElement>('.observatory > svg')!, svg = getComputedStyle(el);
        // Where the view's middle stands across the sky (the point at the anchor, in the sky's units): between two
        // signs drawn up the camera is drawn back and in again (SkyLens.wijk, OR-7361), its middle going straight
        // across.
        const [ax, ay] = (document.querySelector('.observatory')!.getAttribute('data-anchor') ?? '').split(' ').map(Number);
        const a = ax === undefined || Number.isNaN(ax) ? undefined
          : new DOMPoint(ax, ay).matrixTransform(el.getScreenCTM()!.inverse());
        frames.push({ t: t - t0, x: a ? (a.x - m.e) / m.a : m.e, scale: m.a, out: Number(svg.opacity) < 0.05 });
        if (t - t0 < long) { requestAnimationFrame(read); } else { done(frames); }
      };
      requestAnimationFrame(read);
    }), ms);
  }
  // The frames from the first that moves to the last that does: how long, and the share of the way at each.
  static moved(frames: { t: number; x: number }[]) {
    const end = frames.at(-1)!.x, start = frames.find(f => Math.abs(f.x - frames[0]!.x) < 1e-6)!.x;
    const first = frames.findIndex(f => Math.abs(f.x - start) > 0.01);
    const last = frames.findLastIndex(f => Math.abs(f.x - end) > 0.01);
    const share = frames.slice(first, last + 1).map(f => (f.x - start) / (end - start));
    return { ms: frames[last + 1]!.t - frames[Math.max(0, first - 1)]!.t, share, start, end };
  }
}

describe.skipIf(!process.env.KYRIE_BROWSER)('Interface › The sky floats, frame by frame', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => {
    site = await mkdtemp(join(tmpdir(), 'kyrie-sky-drift-'));
    await SiteBuild.site(site, {});
    browser = await MonoBrowser.launch();
  }, 300000);
  afterAll(async () => { await browser?.close(); await rm(site, { recursive: true, force: true }); });

  it('drifts from one constellation to the next, eased in and out, never past it', async () => {
    const { page, errors } = await MonoBrowser.page(browser, { width: 1280, height: 800 }, { site, query: '?world=kite&origin=kin' });
    await Drift.sign(page);
    await Drift.to(page, 2, SkyDrift.ms + 800);
    const frames = await Drift.to(page, 6, SkyDrift.ms + 800), moved = Drift.moved(frames);
    console.log(`sky drift: ${Math.round(moved.ms)} ms over ${moved.share.length} frames; shares ${
      moved.share.filter((_, i) => i % 8 === 0).map(s => s.toFixed(3)).join(' ')}`);
    expect(moved.ms).toBeGreaterThan(SkyDrift.ms * 0.85);
    expect(moved.ms).toBeLessThan(SkyDrift.ms * 1.25);
    expect(moved.share.every((s, i) => s >= -1e-3 && s <= 1 + 1e-3
      && (i === 0 || s >= moved.share[i - 1]! - 1e-3))).toBe(true);
    // Slow at both ends: the first tenth of the time covers little of the way, as does the last.
    const tenth = Math.max(1, Math.round(moved.share.length / 10));
    expect(moved.share[tenth - 1]!).toBeLessThan(0.08);
    expect(moved.share.at(-tenth)!).toBeGreaterThan(0.92);
    expect(errors).toEqual([]);
    await page.close();
  }, 240000);

  it('for less motion, never stands between the two: the view goes out, and comes back drawn up to the next', async () => {
    const { page, errors } = await MonoBrowser.page(browser, { width: 1280, height: 800 },
      { site, query: '?world=kite&origin=kin', reduced: true });
    await Drift.sign(page);
    await Drift.to(page, 2, 800);
    const frames = await Drift.to(page, 6, 1000), from = frames[0]!.x, to = frames.at(-1)!.x;
    expect(Math.abs(to - from)).toBeGreaterThan(1);
    // Every frame shows the one sign or the other, and the change is made out of sight.
    expect(frames.filter(f => Math.abs(f.x - from) > 0.01 && Math.abs(f.x - to) > 0.01)).toEqual([]);
    const changed = frames.findIndex(f => Math.abs(f.x - to) <= 0.01);
    expect(frames.slice(Math.max(0, changed - 1), changed + 1).some(f => f.out)).toBe(true);
    expect(errors).toEqual([]);
    await page.close();
  }, 240000);
});

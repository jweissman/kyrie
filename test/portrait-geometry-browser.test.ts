/// <reference lib="dom" />
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Page } from 'playwright-core';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';
import type { MonoDriver } from './support/mono-driver';
import { LensPages } from './support/lens-pages';
import { Turned } from './support/turned';

// Portraits are true circles (OR-504, the owner's playtest of 24 November): wherever a face is drawn small, its box is
// square and round, and its picture covers it. Measured on the first hour's pages that draw faces, at a laptop's
// 1280 by 800 and a phone's 390 by 844: who is here on Fenkeep's green, the character's page of the book, the people
// of a busy place, and the company and the rats in a fight. Opt in with KYRIE_BROWSER=1.
interface Face { where: string; w: number; h: number; round: boolean; cover: boolean }
class Faces {
  // A foe's likeness in a fight is a plate on its card, never an oval (the owner's playtest of 27 November, OR-1493):
  // only the company's faces there are measured round, each a member of its block under the foes since OR-8024.
  static readonly selector = ['.plate .face', '.portraits .portrait .face', '.fight .ours :is(.fighter, .member) .face',
    '.character .head-of .likeness', '.lens-face', '.signature .face', '.roster .face'].join(', ');
  static async measure(page: Page, where: string): Promise<Face[]> {
    return page.evaluate(([sel, at]) => [...document.querySelectorAll(sel)].flatMap(e => {
      const r = e.getBoundingClientRect(), s = getComputedStyle(e);
      if (r.width === 0 || r.height === 0 || s.visibility === 'hidden') { return []; }
      const img = e instanceof HTMLImageElement ? e : e.querySelector(':scope > img');
      const fit = img ? getComputedStyle(img).objectFit : 'cover';
      const radius = parseFloat(s.borderTopLeftRadius), pct = s.borderTopLeftRadius.endsWith('%');
      return [{ where: `${at}: ${e.className}`, w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10,
        round: pct ? radius >= 50 : radius >= r.width / 2 - 0.5,
        cover: fit === 'cover' || e.classList.contains('whole') || (!!img && img.classList.contains('whole')) }];
    }), [Faces.selector, where] as const);
  }
  // Gone to by the places lens, as the fight's geometry walks it.
  static async to(page: Page, d: MonoDriver, place: string) {
    await LensPages.way(page, s => d.click(s), place);
  }
  static wrong(faces: Face[]): string[] {
    return faces.filter(f => Math.abs(f.w - f.h) > 0.6 || !f.round || !f.cover)
      .map(f => `${f.where} ${f.w}x${f.h}${f.round ? '' : ' not round'}${f.cover ? '' : ' not covered'}`);
  }
}

describe.skipIf(!process.env.KYRIE_BROWSER)('portraits', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => {
    site = await mkdtemp(join(tmpdir(), 'kyrie-portraits-'));
    await SiteBuild.site(site, {});
    browser = await MonoBrowser.launch();
  }, 300000);
  afterAll(async () => { await browser?.close(); await rm(site, { recursive: true, force: true }); });

  // One life for both sizes, the faces measured at each where they are drawn (Turned): it had begun one a size.
  const sizes = [[1280, 800], [390, 844]] as const;
  it('at 1280x800 and 390x844 are square and round wherever a face is drawn', async () => {
    const [width, height] = sizes[0];
    const { page, driver: d, errors } = await MonoBrowser.page(browser, { width, height }, { site, query: '?world=a1&origin=kin' });
    const faces: Face[] = [], to = (place: string) => Faces.to(page, d, place);
    const measure = async (where: string) => (await Turned.each(page, sizes, size => Faces.measure(page, `${where} at ${size}`)))
      .flat();
    await page.waitForSelector('[data-mode="create"]', { timeout: 120000 });
    faces.push(...await measure('creation'));
    await page.click('[data-action="start"]');
    await page.waitForSelector('[data-mode="explore"]', { timeout: 120000 });
    await to('region__s2_green');
    await d.talk();
    faces.push(...await measure('who is here'));
    // The talk lens put away by its mark, as a player presses it again. Escape puts it away too since OR-7131
    // (test/small/talk-lens-put-away); when this walk was written Escape with it open was the way out of play.
    await page.click('.rail-mark.opens-talk'); await d.settle();
    await d.mode('c');
    faces.push(...await measure('the character'));
    await page.keyboard.press('e'); await d.settle();
    await d.talk();
    await d.click('.surface .portraits [data-subject="region__s2_merchant"] .portrait');
    // The job is asked after once told what the matter is (OR-423, OR-370).
    await d.pick(c => /what the matter is/.test(c.label), 'what the matter is');
    await d.pick(c => /^Ask about the rats in the corn-store/.test(c.label), 'the rats');
    await d.away();
    await to('region__s2_u_store'); await to('region__s2_u_cellar');
    await d.pick(c => /light|Light/.test(c.label), 'a light');
    // The nest's buck: by a light the warren's two rats are a warrior's in one act (Foregone).
    await to('region__s2_u_warren'); await to('region__s2_u_nest');
    await d.pick(c => c.id === 'region__s2_u_buck/0:Attack', 'the buck');
    for (let i = 0; i < 200 && !((await d.inspect()).combat?.ours); i++) { await page.waitForTimeout(30); }
    await d.engage();
    faces.push(...await measure('a fight'));
    const where = new Set(faces.map(f => f.where.split(':')[0]!.replace(/ at \d+x\d+$/, '')));
    // Measured at both sizes, wherever a face is drawn at one.
    expect(new Set(faces.map(f => /at (\d+x\d+):/.exec(f.where)?.[1])).size).toBe(sizes.length);
    expect([...where].sort()).toEqual(expect.arrayContaining(['a fight', 'the character', 'who is here']));
    expect(Faces.wrong(faces)).toEqual([]);
    expect(errors).toEqual([]);
  }, 300000);
});

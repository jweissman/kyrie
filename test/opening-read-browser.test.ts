/// <reference lib="dom" />
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Page } from 'playwright-core';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';
import { refused } from './support/mill-journey';
import { SetOut } from './support/set-out';

// The opening's pages are read before they go (OR-7269; the owner's play, 2 December: the opening's last page "says
// something but I completely miss it; it's way too quick but clearly different screen/options"). In a1, painted, at a
// desk's size: a click off the way on goes nowhere (the player is shown the button); and what came of the answer on
// the road stands at least a reading time however the hand goes on clicking where it answered (its Go on had taken the
// second click of the hand that answered as soon as the answer came: its hold was counted from the press that asked
// for it, and that page had none). By an origin that meets someone on the road: a1's own, since its worlds are drawn by
// key (OR-10361), is the herb-wife's errand, which meets no one.
class Opening {
  static beat(page: Page) { return page.locator('[data-beat]').first().getAttribute('data-beat'); }
  // The way on pressed, or what the page shows in its place: the nightly of 17 December (50006601706) waited 30 s on
  // a way on that was not drawn, and said nothing of what was.
  static async on(page: Page) {
    const on = page.locator('.prologue-page .go-on').first();
    if (await on.waitFor({ timeout: 15000 }).then(() => true, () => false)) { await on.click(); return; }
    const shown = await page.evaluate(() => {
      const s = (window as unknown as { kyrieMono: { inspect(): { mode: string; pending: boolean; error: string;
        place?: { id: string }; log: unknown[] } } }).kyrieMono.inspect();
      const article = document.querySelector('#page');
      return { mode: s.mode, pending: s.pending, error: s.error, place: s.place?.id, page: article?.getAttribute('data-page'),
        beat: document.querySelector('[data-beat]')?.getAttribute('data-beat'), log: s.log.slice(-2),
        words: (article?.textContent ?? '').replace(/\s+/g, ' ').slice(0, 400) };
    });
    throw new Error(`the opening's way on is not drawn; the page shows ${JSON.stringify(shown)}`);
  }
  // From now, each page of the opening as it comes and how long it stood, until the place comes or ms pass.
  static stood(page: Page, ms: number) {
    return page.evaluate(long => new Promise<{ beat: string; ms: number }[]>(done => {
      const out: { beat: string; ms: number; at: number }[] = [], t0 = performance.now();
      const read = (t: number) => {
        const beat = document.querySelector('[data-beat]')?.getAttribute('data-beat') ?? 'place';
        if (out.at(-1)?.beat !== beat) { out.push({ beat, ms: 0, at: t }); }
        out.at(-1)!.ms = t - out.at(-1)!.at;
        if (t - t0 < long && beat !== 'place') { requestAnimationFrame(read); } else { done(out.map(({ beat: b, ms: m }) => ({ beat: b, ms: Math.round(m) }))); }
      };
      requestAnimationFrame(read);
    }), ms);
  }
}

describe.skipIf(!process.env.KYRIE_BROWSER)('the opening\'s pages read before they go', () => {
  let site = '', built = false, browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => {
    site = process.env.KYRIE_SPEC_SITE ?? '';
    if (!site) { site = await mkdtemp(join(tmpdir(), 'kyrie-opening-read-')); await SiteBuild.site(site, {}); built = true; }
    browser = await MonoBrowser.launch();
  }, 300000);
  afterAll(async () => { await browser?.close(); if (built) { await rm(site, { recursive: true, force: true }); } });

  // OR-9898 and OR-10023. These are deliberately short presses. MonoDriver.enter would hold a held row.
  for (const size of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
    it(`keeps the pit date and shows each item taken at ${size.width}`, async () => {
      const { page, driver, errors } = await MonoBrowser.page(browser, size, { site, pointer: true, query: '' });
      const life = { campaign: 'world', seed: 'talirawe', origin: 'debt', opening: 'oubliette',
        party: [{ name: 'Gytha', raceId: 'human', classId: 'ranger', weapon: 'shortbow', armor: 'leather' }] };
      await page.waitForFunction(() => 'kyrieMono' in window);
      await page.evaluate(`window.kyrieMono.begin(${JSON.stringify(life)})`);
      await MonoBrowser.entered(page, ['explore'], 180000);
      await driver.settle();
      const hour = page.locator('[data-id="clock"] .hour');
      const date = async () => {
        expect(await hour.isVisible()).toBe(true);
        // Its words, not their dress: a head set smaller has them in plain case, one at its full size in capitals
        // (HeadYield), and the draught's telling is shorter than what stood before it (nightly 51003655881).
        const when = (await hour.textContent())!.trim();
        expect(when).toMatch(/\d+\s+\S+/);
        return when.split(', ').at(-1);
      };
      const before = await date();
      const turn = page.locator('[data-choice]:visible', { hasText: 'Turn your back to the draught' }).first();
      await turn.tap();
      await driver.settle();
      expect(await page.locator('.world-page').innerText()).toContain('You crouch, your coat held open');
      expect(await date()).toBe(before);
      // OR-10041. Through Search in the order of the cold run. Its rats come up the race now and never to the heap
      // (OR-11019), so what is read after each item is the item's own telling.
      for (let n = 0; n < 3 && (await driver.inspect()).choices.some(c => c.label.startsWith('Strike a match')); n++) {
        await driver.choose('Strike a match');
      }
      // Morrow, come to the grate for the light, is refused on his own page before Wenna is asked.
      await driver.choose(...refused);
      await driver.askAtPlace('Ask Wenna how to get out');
      await driver.away();
      await driver.choose('Bank the fire', 'Take Kell as he steps off the ladder');
      // Missed, he is fought; beaten, he is tied in the straw and the ladder stands (a loss puts back the bolt, and
      // the reading ends there said).
      if (await page.locator('.fight').count()) { await driver.fight(); }
      await driver.choose('To the wheel cellar');
      for (const item of ['shortbow', 'leather armor', 'bedroll']) {
        const row = await driver.inLens('look', 'Collect your ' + item);
        if (!await row.count()) {
          throw new Error(`Missing ${item} on ${await page.locator('.world-page').innerText()}`);
        }
        const id = await row.getAttribute('data-act');
        expect(id).toBeTruthy();
        await row.tap();
        await driver.settle();
        const response = page.locator('[data-id="response"]');
        const words = await response.innerText();
        expect(words).toContain('You take your ' + item);
        // A result below the clipped column reads as silence, even though innerText includes it.
        await page.waitForFunction(() => {
          const first = document.querySelector('[data-id="response"] p')?.getBoundingClientRect();
          const column = document.querySelector('.told-col')?.getBoundingClientRect();
          return first && column && first.top >= column.top - 1 && first.bottom <= column.bottom + 1;
        }, null, { timeout: 3000 });
        expect((await driver.inspect()).choices.some(c => c.id === id)).toBe(false);
        expect(await row.count()).toBe(0);
      }
      expect(errors).toEqual([]);
      await page.close();
    }, 300000);
  }

  it('goes on only by its way on, and holds what came of the answer a reading time under a clicking hand', async () => {
    const { page, errors } = await MonoBrowser.page(browser, { width: 1280, height: 800 },
      { site, query: '?world=a1&origin=kin&opening' });
    await page.waitForSelector('[data-mode="create"]', { timeout: 120000 });
    await SetOut.now(page);
    await page.waitForSelector('[data-beat="0"] .go-on:not([disabled])', { timeout: 120000 });
    await page.waitForTimeout(1600);
    // Clicks off the way on: on the words, the painting, the corners.
    for (const [x, y] of [[300, 600], [640, 300], [1000, 700], [100, 100]] as const) {
      await page.mouse.click(x, y); await page.waitForTimeout(300);
    }
    expect(await Opening.beat(page)).toBe('0');
    // On through the beats by the way on, to the meeting on the road: each page read before its way on is pressed,
    // and looked at again once read, its next page drawn from the engine's answer to the press before (the opening's
    // pages the engine's since OR-10160: the nightly of 18 December read a page before its answer drew the meeting,
    // and pressed a way on the meeting has none of).
    for (let i = 0; i < 12 && await Opening.beat(page) !== 'meeting'; i++) {
      await page.waitForTimeout(1600);
      if (await Opening.beat(page) === 'meeting') { break; }
      await Opening.on(page);
    }
    expect(await Opening.beat(page)).toBe('meeting');
    await page.waitForTimeout(800);
    // Answered, and the hand goes on clicking where it answered, every 120 ms until the place comes. By the last
    // answer, leaving them to it, which is settled at once: a1's first, standing up to a pedlar's robbers, is a try
    // that may come to a fight, with no page of what came of it before the fight is over.
    const answer = (await page.locator('.prologue-page [data-action="answer"]').last().boundingBox())!;
    const at = { x: answer.x + answer.width / 2, y: answer.y + answer.height / 2 };
    const watched = Opening.stood(page, 20000);
    // Then where the way on has come up, as a hand that answered there would have it under it.
    const on = page.locator('[data-beat="after"] .go-on').first();
    // Until the place has come: the hand had stopped after seventeen clicks, two seconds of them, and on a runner a
    // third slower than most the answer came so late that they were over before the way on could be pressed (nightly
    // 51558645513, 28 December). A page that never went on would still be the last seen when the watch ends.
    for (const t0 = Date.now(); Date.now() - t0 < 20000 && await page.locator('[data-beat]').count();) {
      const up = await on.count() ? await on.boundingBox({ timeout: 500 }).catch(() => null) : null;
      await page.mouse.click(up ? up.x + up.width / 2 : at.x, up ? up.y + up.height / 2 : at.y);
      await page.waitForTimeout(120);
    }
    const pages = await watched, after = pages.find(p => p.beat === 'after');
    if (process.env.KYRIE_SPEC_LOG) { console.log(JSON.stringify(pages)); }
    expect(after).toBeTruthy();
    expect(after!.ms).toBeGreaterThanOrEqual(1300);
    // And is gone on from by that hand once it may be: its clicks had been landing on the way on.
    expect(pages.at(-1)!.beat).toBe('place');
    expect(errors).toEqual([]);
    await page.close();
  }, 300000);

  // The first page shown while the world is made is the opening's own first page, or none: the wanderer's had been its
  // arrival, and the opening's real first page (why you came) came over it once the world was made.
  // In the oubliette, whose first voice is told over the dark: a new game's seed draws the hole beside it since
  // 13fd9f9fe (OR-7913), which tells none (none: OR-8826, seen nothing half the nights).
  it('shows, while the world is made, the opening\'s own first page or none', async () => {
    const { page, errors } = await MonoBrowser.page(browser, { width: 1280, height: 800 },
      { site, query: '?opening&origin=wanderer&stock=oubliette' });
    // A new game from the title, as a player begins one: its country drawn, the life made at once.
    await page.locator('button', { hasText: /New Game/ }).first().click();
    const told = page.evaluate(() => new Promise<string[]>(done => {
      const seen: string[] = [], t0 = performance.now();
      const read = (t: number) => {
        const beat = document.querySelector('[data-beat="0"] [data-id="beat"]')?.textContent ?? '';
        if (beat && seen.at(-1) !== beat) { seen.push(beat); }
        if (t - t0 < 150000 && !document.querySelector('[data-mode="prologue"] [data-beat="0"] .go-on, [data-beat="0"].prologue-page:not([data-mode="loading"])')) {
          requestAnimationFrame(read);
        } else { done(seen); }
      };
      requestAnimationFrame(read);
    }));
    await page.locator('button', { hasText: /at once/ }).first().click();
    const seen = await told;
    if (process.env.KYRIE_SPEC_LOG) { console.log(JSON.stringify(seen)); }
    expect(seen.length).toBeGreaterThan(0);
    expect(seen.map(t => t.slice(0, 50))).toEqual([seen[0]!.slice(0, 50)]);
    expect(errors).toEqual([]);
    await page.close();
  }, 300000);
});

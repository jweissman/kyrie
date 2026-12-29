/// <reference lib="dom" />
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';
import { SetOut } from './support/set-out';

// What someone answers is read from its first words, whatever it brings with it (M22's second review, OR-40: Fox's
// reply to the letter had been pushed off the top of the conversation, "You know now" and "A new aim" whole beneath
// it). On a phone, Bask asked about the rats in the corn-store: her answer begins in view, the four whole under it; the
// aim it brings is the Book's news and the menu's to offer, not said under an answer (the owner, 29 November).
describe.skipIf(!process.env.KYRIE_BROWSER)('an answer that brings an aim', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => {
    site = await mkdtemp(join(tmpdir(), 'kyrie-reply-'));
    await SiteBuild.site(site, {});
    browser = await MonoBrowser.launch();
  }, 300000);
  afterAll(async () => { await browser?.close(); await rm(site, { recursive: true, force: true }); });

  it('is read from its first words on a phone', async () => {
    const { page, errors, driver } = await MonoBrowser.page(browser, { width: 390, height: 844 },
      { site, pointer: false, query: '?world=a1&origin=kin' });
    await page.waitForSelector('[data-mode="create"]', { timeout: 120000 });
    await SetOut.now(page);
    await page.waitForSelector('[data-mode="explore"]', { timeout: 120000 });
    await driver.go('s2_green'); await driver.talk();
    await page.click('.surface .portraits [data-subject="region__s2_merchant"] .portrait'); await driver.settle();
    // The talk opens at its first words, under the card of whoever says them, whole (OR-11372, OR-11373, OR-11316).
    expect(await page.evaluate(() => {
      const card = document.querySelector('.talk .speaker')!.getBoundingClientRect(), talk = document.querySelector('.talk')!;
      const first = document.querySelector('.talk .line')!.getBoundingClientRect();
      const likeness = document.querySelector('.talk .sitter')!.getBoundingClientRect();
      return { scrolled: talk.scrollTop + document.querySelector('.dialogue')!.scrollTop,
        named: card.top >= likeness.bottom - 1,
        under: first.top >= card.bottom && first.top - card.bottom < 40, seen: first.bottom < innerHeight };
    })).toEqual({ scrolled: 0, named: true, under: true, seen: true });
    // The job is asked after once told what the matter is (OR-423, OR-370).
    await driver.pick(c => /how things are/.test(c.label), 'how things are');
    await driver.pick(c => /^Ask about the rats in the corn-store/.test(c.label), 'the rats');
    await page.waitForTimeout(400);
    const seen = await page.evaluate(() => {
      const box = document.querySelector('.dialogue .lines')!, lines = [...box.querySelectorAll('.line')];
      const you = lines.map(l => l.classList.contains('you')).lastIndexOf(true);
      const answer = lines.slice(you + 1).find(l => /\b(speech|telling|event)\b/.test(l.className));
      const top = box.getBoundingClientRect().top;
      // And the four in view whole beneath it: the record gives way, never the menu (a row had been cut in half).
      const choosing = document.querySelector('.dialogue .answer > .choosing')!;
      return { aim: lines.some(l => l.classList.contains('aim')), answered: !!answer,
        // below the fade over what was said before, where there is any above it (talk.css: 48 px)
        begins: !!answer && answer.getBoundingClientRect().top >= top + (box.scrollTop > 4 ? 47 : -1),
        whole: choosing.scrollHeight - choosing.clientHeight <= 1 };
    });
    expect(seen).toEqual({ aim: false, answered: true, begins: true, whole: true });
    expect(errors).toEqual([]);
    await page.close();
  }, 300000);
});

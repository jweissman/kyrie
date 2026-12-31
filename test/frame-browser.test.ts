/// <reference lib="dom" />
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { readdirSync, statSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Page } from 'playwright-core';
import { Ratchets } from '../scripts/ratchet-ledger';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';
import { SetOut } from './support/set-out';

// Play is held to the screen (Mission 17's commission, IV): the whole page never scrolls, at a desktop's size or a
// phone's, and what is long scrolls within its own leaf. A place opens at a glance (OWN-18, OWN-19): its own line,
// then the life of it, and at most three things worth doing; everyone here is one touch away (Look about), each one
// control there, with what they are doing beside them (a town square had named each of its people twice: the
// play-structure investigation's PT-09), and who is here comes before the rest of the telling (M17-05). A conversation
// keeps its leave-taking in view however long it runs (an instrumented session spent four of its ten scrolls reaching
// it: PT-42). Opt in with KYRIE_BROWSER=1.
class Frame {
  // Each person turned to by their own likeness on the picture, and how many controls on the page offer it (the
  // likeness, and a lead where they are led with).
  static async people(page: Page): Promise<Record<string, number>> {
    return page.evaluate(() => {
      const ids = Array.from(document.querySelectorAll('.surface .portraits .portrait[data-choice$="#talk"]'),
        b => b.getAttribute('data-choice') ?? '');
      const all = Array.from(document.querySelectorAll('[data-choice]'), b => b.getAttribute('data-choice'));
      return Object.fromEntries(ids.map(id => [id, all.filter(x => x === id).length]));
    });
  }
  // Whether one thing is set above another on the page (on a phone's one column, before it).
  static above(page: Page, first: string, second: string): Promise<boolean> {
    return page.evaluate(([a, b]) => document.querySelector(a!)!.getBoundingClientRect().top
      < document.querySelector(b!)!.getBoundingClientRect().top, [first, second]);
  }
  // Seen whole: inside the window, and nothing over it (a phone's dark foot had hidden the leave from any player, its
  // box still inside the glass).
  static inView(page: Page, selector: string): Promise<boolean> {
    return page.locator(selector).evaluate(e => {
      const r = e.getBoundingClientRect(), x = r.left + r.width / 2;
      return r.top >= 0 && r.bottom <= innerHeight && r.width > 0
        && [r.top + 4, r.bottom - 4].every(y => e.contains(document.elementFromPoint(x, y)));
    });
  }
}

describe.skipIf(!process.env.KYRIE_BROWSER)('play held to the screen', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => {
    site = await mkdtemp(join(tmpdir(), 'kyrie-frame-'));
    await SiteBuild.site(site, {});
    browser = await MonoBrowser.launch();
  }, 300000);
  afterAll(async () => { await browser?.close(); await rm(site, { recursive: true, force: true }); });

  // Each life here begins as kite's brothers' errand (?origin=kin), at the bridge-foot with a brother there: a life's
  // reason for coming is drawn by who it is (Circumstances), and the quick-started one's is a courier's elsewhere.
  it.each([[1440, 900], [390, 844]])('at %i by %i: never scrolls the page, names each person by their likeness, opens a talk at its first words',
    async (width, height) => {
      const { page, errors, driver } = await MonoBrowser.page(browser, { width, height },
        { site, pointer: width < 500, query: '?world=kite&origin=kin' });
      await page.waitForSelector('[data-mode="create"]', { timeout: 120000 });
      await SetOut.now(page);
      await page.waitForSelector('[data-mode="explore"]', { timeout: 60000 });
      expect((await MonoBrowser.metrics(page)).scroll).toBe(false);
      await driver.pick(c => c.id === 'exit:region__s2_green', 'the bridge-foot');
      expect((await MonoBrowser.metrics(page)).scroll).toBe(false);
      // At a glance: the place told whole, then your brother on the rail, then at most four things worth doing.
      expect(await Frame.above(page, '[data-region="glance"] .setting', '[data-region="glance"] .life')).toBe(true);
      expect(await page.locator('[data-region="glance"] [data-promoted]').count()).toBeLessThanOrEqual(4);
      // Who is here is on the picture, each a likeness, each the one way to them (those whose work is the heart's and
      // your brother: the rest of the town work in its lanes and fields since Mission 18's commons), and the page still
      // does not scroll.
      await driver.talk();
      expect(await page.locator('.surface .portraits .portrait').count()).toBeGreaterThan(1);
      await driver.lookAbout();
      const people = await Frame.people(page);
      expect(Object.keys(people).length).toBeGreaterThan(1);
      // Each by their likeness, and one led with for something also among the acts (the owner, 12 November), no more.
      expect(Object.values(people).every(n => n <= 2)).toBe(true);
      expect((await MonoBrowser.metrics(page)).scroll).toBe(false);
      // Turned to someone: the conversation's leave-taking is on the screen, and still is after a question. The row
      // that turns to your brother is titled by what he is led for, and asks it at that press (OR-2324): the
      // question is asked as the talk opens (OR-8415: the spec had looked for it among the rows after).
      await driver.pick(c => /#talk$/.test(c.id) && /brother|drover__son/i.test(c.label + c.id), 'your brother');
      expect((await driver.inspect()).mode).toBe('talk');
      expect(await page.locator('.dialogue').innerText()).toMatch(/what he means to do/);
      // It opens at its first words, whatever stands under them (OR-11372; the owner, 25 December: "Conversation
      // shouldn't start scrolled"): the leave had been brought into view here, and the first of what is said put off
      // the top by it.
      expect(await Frame.inView(page, '.dialogue .line >> nth=0')).toBe(true);
      // The way out of the talk is in view, a row below the fold or not (OR-13457); asked to go on, the page still does
      // not scroll, and the talk is over with his last answer (OR-13285), nothing left on the page to put away.
      expect(await Frame.inView(page, '.page-away')).toBe(true);
      const on = (await driver.inspect()).choices.find(c => /to go on$/.test(c.label));
      if (on) { await driver.pick(c => c.id === on.id, 'him to go on'); }
      const talking = (await driver.inspect()).mode === 'talk';
      expect([(await MonoBrowser.metrics(page)).scroll, await page.locator('.page-away').count()])
        .toEqual([false, talking ? 1 : 0]);
      // A book is a page of its own under the head, scrolled within itself.
      if (talking) { await driver.back(); }
      await driver.mode('c');
      expect([(await driver.inspect()).mode, (await MonoBrowser.metrics(page)).scroll]).toEqual(['party', false]);
      expect(errors).toEqual([]);
      await page.close();
    }, 240000);
  // On an upright tablet a person's painting takes what the conversation leaves, and the conversation stands at the
  // foot of the page: neither the lower half left empty (M17-44) nor the words said squeezed out by eleven replies.
  it('at 820 by 1180: sits a conversation at the foot of the page, its words and its leave in view', async () => {
    const { page, errors, driver } = await MonoBrowser.page(browser, { width: 820, height: 1180 },
      { site, pointer: true, query: '?world=kite&origin=kin' });
    await page.waitForSelector('[data-mode="create"]', { timeout: 120000 });
    await SetOut.now(page);
    await page.waitForSelector('[data-mode="explore"]', { timeout: 60000 });
    await driver.pick(c => c.id === 'exit:region__s2_green', 'the bridge-foot');
    await driver.pick(c => /^Into the Merry Sun/.test(c.label), 'the inn');
    await driver.pick(c => /#talk$/.test(c.id) && /Aspen/.test(c.label), 'the innkeeper');
    const talk = await page.evaluate(() => {
      const d = document.querySelector('.dialogue')!.getBoundingClientRect(), l = document.querySelector('.dialogue .lines')!;
      // Three things to say at most, the rest under Something else (the owner, 5 November: an innkeeper had stood
      // with twenty-five at once), and the way out of the talk in the corner (DR-332).
      const shown = document.querySelectorAll('.dialogue .choosing > .replies:not(.more-talk, .to-trade) > li').length;
      return { foot: innerHeight - d.bottom < 40, said: l.scrollHeight - l.clientHeight <= 1,
        replies: shown > 0 && shown <= 3 && !!document.querySelector('.dialogue .more-talk') };
    });
    expect([talk, await Frame.inView(page, '.page-away')])
      .toEqual([{ foot: true, said: true, replies: true }, true]);
    expect(errors).toEqual([]);
    await page.close();
  }, 240000);
  // Read whole before the page can draw its title, and before its engine can answer: each has a ceiling, in tenths of a
  // megabyte as it ships, so that neither grows unseen (OR-14085: the page's had come to 10.6, six of them the
  // engine's own tables, and the engine's to 15.7). test/small/page-imports says what may be in the page's at all.
  it('weigh no more than they did: the page\'s script and its engine\'s', () => {
    const kept = Ratchets.group('script-bytes');
    const tenths = (file: string) => Math.ceil(statSync(join(site, file)).size / 1e5) / 10;
    expect(tenths('mono.js')).toBeLessThanOrEqual(kept.page!);
    expect(tenths('engine.js')).toBeLessThanOrEqual(kept.engine!);
    expect(tenths(readdirSync(site).find(f => f.startsWith('tables-'))!)).toBeLessThanOrEqual(kept.tables!);
  });
});

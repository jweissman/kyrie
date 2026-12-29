/// <reference lib="dom" />
import type { Page } from 'playwright-core';
import { SheetGeometry } from '../../scripts/contact-sheet-geometry';
import { FightSave } from './fight-save';
import { MonoBrowser } from './mono-browser';
import type { MonoDriver } from './mono-driver';

// A line is shown whole or not at all, and where there is more above or below, a sign says so (Scrolled, and its one
// cover in foundations.css). A talk on a phone had its last reply cut across the middle and its header's lower half at
// the top (OR-10907, OR-11013), a fight's telling the foot of one line and the head of the next (OR-8019, OR-11630),
// and the Spectrum the upper half of what a fourth foe means to do (OR-11631). Read by test/talk-composed-browser and
// test/fight-fit-browser.
export class WholeLines {
  // What is cut on the page as the contact sheets measure it, and each scroller that holds more and does not say so.
  static async read(page: Page): Promise<{ cut: string[]; unsaid: string[] }> {
    const { breaches } = await SheetGeometry.measure(page);
    const unsaid = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>(
      '.talk, .talk .dialogue, .fight .telling > .beat, .fight .fresh, .zx-foes, .zx-coming, .zx-text')].flatMap(e => {
      if (getComputedStyle(e).overflowY === 'visible' || !e.clientHeight) { return []; }
      // At a desk a talk's page scrolls nothing itself: what is said does, in it, and says so.
      if (e.matches('.talk') && getComputedStyle(e).overflowY === 'hidden') { return []; }
      // Words below its foot, and not its own clearance alone.
      const range = document.createRange(), foot = e.getBoundingClientRect().bottom;
      range.selectNodeContents(e);
      const more = [...range.getClientRects()].some(r => r.width > 1 && r.height < 60 && r.bottom > foot + 2);
      return [...more && !('more' in e.dataset) ? [`${e.className}: more below`] : [],
        ...e.scrollTop > 8 && !('above' in e.dataset) ? [`${e.className}: more above`] : []];
    }));
    return { cut: [...breaches.filter(b => b.kind === 'cut').map(b => b.where), ...await WholeLines.edges(page)], unsaid };
  }
  // The edge of an outlined paragraph none of whose words are in view, past what covers them.
  static async edges(page: Page): Promise<string[]> {
    return page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.fight .telling > .beat')].flatMap(e => {
      const own = e.getBoundingClientRect(), px = (name: string) => parseFloat(e.style.getPropertyValue(name)) || 0;
      const top = own.top + ('above' in e.dataset ? px('--cut-head') : 0);
      const bottom = own.bottom - ('more' in e.dataset ? px('--cut-foot') : 0);
      return [...e.querySelectorAll('p')].filter(p => {
        const box = p.getBoundingClientRect(), range = document.createRange(); range.selectNodeContents(p);
        return parseFloat(getComputedStyle(p).borderBottomWidth) > 0 && box.bottom > top + 1 && box.top < bottom - 1
          && ![...range.getClientRects()].some(r => r.bottom > top + 1 && r.top < bottom - 1);
      }).map(p => `the edge of "${p.textContent?.slice(0, 40)}" alone`);
    }));
  }
  static async at(page: Page, share: number): Promise<void> {
    await page.evaluate(to => {
      const e = [...document.querySelectorAll<HTMLElement>('.talk, .talk .dialogue')]
        .find(x => x.scrollHeight > x.clientHeight + 1 && getComputedStyle(x).overflowY !== 'visible');
      if (e) { e.scrollTop = (e.scrollHeight - e.clientHeight) * to; }
    }, share);
    await page.waitForTimeout(250);
  }
  // A save's fight begun: its candle lit brings the band on, or the company does.
  static async fight(page: Page, driver: MonoDriver, zx: boolean, save: string): Promise<void> {
    await page.waitForFunction(() => 'kyrieMono' in window);
    await page.evaluate(`window.kyrieMono.resume(${JSON.stringify(save)})`);
    await page.waitForSelector(zx ? '.zx [data-row]' : '[data-mode="explore"]', { timeout: 120000 });
    await driver.settle();
    const row = (text: RegExp) => page.locator(zx ? '.zx [data-row]' : 'ol.led [data-choice], .choice-row',
      { hasText: text }).first();
    if (await row(/light a candle/i).count()) { await row(/light a candle/i).click(); }
    const root = zx ? '.zx-fight' : '.fight';
    const came = await page.waitForSelector(root, { timeout: 4000 }).catch(() => undefined);
    if (!came) { await row(/^\s*Attack/).click(); }
    await page.waitForSelector(root); await driver.settle();
    if (!zx) { await driver.engage(); } else if (await row(/^\s*Engage/).count()) { await row(/^\s*Engage/).click(); }
    await page.waitForTimeout(900);
  }
  // Whether a talk begun with whoever is met first is whole as it goes on, and wherever it is scrolled to: every place
  // where it is not.
  static async talk(page: Page, driver: MonoDriver): Promise<string[]> {
    await MonoBrowser.scripted(page, 'a1', 'kin'); await driver.settle();
    await page.locator('ol.led [data-choice$="#talk"]').first().click(); await driver.settle();
    const rows = page.locator('.talk .choice-row'), faults: string[] = [];
    const look = async (at: string) => {
      const { cut, unsaid } = await WholeLines.read(page);
      faults.push(...[...cut, ...unsaid].map(f => `${at}: ${f}`));
    };
    for (let asked = 0; asked < 5 && await rows.count() > 1; asked++) {
      await rows.first().click(); await driver.settle(); await page.waitForTimeout(400);
      await look(`asked ${asked}`);
    }
    for (const share of [0, 0.2, 0.45, 0.7, 1]) { await WholeLines.at(page, share); await look(`at ${share}`); }
    return faults;
  }
  // And a fight of two against so many zombies, turn after turn.
  static async turns(page: Page, driver: MonoDriver, zx: boolean, count: number): Promise<string[]> {
    const faults: string[] = [];
    await WholeLines.fight(page, driver, zx,
      await FightSave.against(FightSave.people.slice(0, 2), { kind: 'zombie', count, level: 1 }));
    for (let turn = 0; turn < 4; turn++) {
      const { cut, unsaid } = await WholeLines.read(page);
      faults.push(...[...cut, ...unsaid].map(f => `turn ${turn}: ${f}`));
      await page.keyboard.press('t'); await page.waitForTimeout(2500); await driver.settle();
    }
    return faults;
  }
}

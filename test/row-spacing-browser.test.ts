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
import { Rail } from './support/rail';
import { SetOut } from './support/set-out';

// One row model, one spacing (OR-505, the owner's playtest of 24 November): in every menu a page draws (each element
// PageFrame marked its menu), the rows one over another stand the same distance apart, whatever group or list each is
// of. Measured at a laptop's 1280 by 800 and a phone's 390 by 844 on the pages of the first hour that have menus: the
// title, how a life begins, Options, a step of creation, the place at rest, the places lens, a conversation, the Notes
// and a fight's hand. Rows side by side (a two-column step) are each column measured apart.
// Opt in with KYRIE_BROWSER=1.
class Rows {
  // Every menu's gaps between rows one over another, by its column, where nothing is said between them (a group's
  // heading stands apart, as a page's words do): each gap the one spacing, the page's --row-gap.
  static async uneven(page: Page, where: string): Promise<string[]> {
    return page.evaluate(at => {
      const out: string[] = [], px = (v: string) => {
        const probe = document.createElement('div'); probe.style.height = v; document.body.append(probe);
        const h = probe.getBoundingClientRect().height; probe.remove(); return h;
      };
      document.querySelectorAll('[data-menu]').forEach((menu, m) => {
        // As its page gives it: by a mouse the rows of a place and of a talk touch (DR-682).
        const within = menu.querySelector('.choice-row') ?? menu;
        const gap = px(getComputedStyle(within).getPropertyValue('--row-gap') || '0px');
        // Each row with its words, so that what breaks the distance is named (OR-8745).
        const rows = [...menu.querySelectorAll('.choice-row')].filter(r => !r.parentElement?.closest('.choice-row'))
          .map(r => Object.assign(r.getBoundingClientRect(), { words: (r.textContent ?? '').trim().slice(0, 24) }))
          .filter(r => r.width > 0 && r.height > 0);
        const said = [...menu.querySelectorAll('p, h1, h2, h3, h4, .label, summary')]
          .filter(e => !e.closest('.choice-row')).map(e => e.getBoundingClientRect()).filter(r => r.height > 0);
        const columns = new Map<number, (typeof rows)[number][]>();
        for (const r of rows) { const x = Math.round(r.left); columns.set(x, [...columns.get(x) ?? [], r]); }
        for (const [x, col] of columns) {
          const sorted = col.sort((a, b) => a.top - b.top);
          const off = sorted.slice(1).flatMap((r, i) => {
            const above = sorted[i]!, between = said.some(s => s.top >= above.bottom - 1 && s.bottom <= r.top + 1);
            const g = Math.round((r.top - above.bottom) * 10) / 10;
            return between || Math.abs(g - gap) <= 1 ? [] : [`${g} (${above.words} / ${r.words})`];
          });
          if (off.length) { out.push(`${at}: menu ${m} at x ${x}: gaps ${off.join(', ')} where ${gap} is the one`); }
        }
      });
      return out;
    }, where);
  }
  // How high the rows of the menu stand, each once.
  static async heights(page: Page): Promise<number[]> {
    return page.locator('[data-menu] .choice-row:visible').evaluateAll(rows =>
      [...new Set(rows.map(r => Math.round((r as HTMLElement).offsetHeight)))]);
  }
  // The room between a full stop and a capital T, as a part of the letters' size, in what a place tells.
  static async stop(page: Page): Promise<number> {
    return page.locator('.told-col').first().evaluate(told => {
      const wide = (text: string) => {
        const s = Object.assign(document.createElement('span'), { textContent: text });
        s.style.cssText = 'position: absolute; white-space: pre;';
        told.append(s);
        const w = s.getBoundingClientRect().width;
        s.remove();
        return w;
      };
      return (wide('sell. The') - wide('sell.') - wide('The')) / parseFloat(getComputedStyle(told).fontSize);
    });
  }
  static async to(page: Page, d: MonoDriver, place: string) {
    await LensPages.way(page, s => d.click(s), place);
  }
}

describe.skipIf(!process.env.KYRIE_BROWSER)('the rows of a menu', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => {
    site = await mkdtemp(join(tmpdir(), 'kyrie-rows-'));
    await SiteBuild.site(site, {});
    browser = await MonoBrowser.launch();
  }, 300000);
  afterAll(async () => { await browser?.close(); await rm(site, { recursive: true, force: true }); });

  it.each([[1280, 800], [390, 844]] as const)('at %ix%i stand one distance apart in every menu', async (width, height) => {
    const uneven: string[] = [];
    const title = await MonoBrowser.page(browser, { width, height }, { site, query: '' });
    const t = title.page;
    await t.waitForSelector('.title-menu .way-in', { timeout: 120000 });
    uneven.push(...await Rows.uneven(t, 'the title'));
    await t.focus('[data-action="begin"]'); await t.keyboard.press('Enter');
    await t.waitForSelector('[data-mode="begin"]');
    uneven.push(...await Rows.uneven(t, 'how a life begins'));
    await t.keyboard.press('Escape');
    await t.click('[data-action="options"]'); await t.waitForSelector('[data-mode="options"]');
    uneven.push(...await Rows.uneven(t, 'options'));
    await t.close();
    const { page, driver: d, errors } = await MonoBrowser.page(browser, { width, height }, { site, query: '?world=a1&origin=kin' });
    await page.waitForSelector('[data-mode="create"]', { timeout: 120000 });
    uneven.push(...await Rows.uneven(page, 'creation'));
    await SetOut.now(page);
    await page.waitForSelector('[data-mode="explore"]', { timeout: 120000 });
    await Rows.to(page, d, 'region__s2_green');
    uneven.push(...await Rows.uneven(page, 'the green'));
    // By a mouse a row of one line is 32 px, and one that wraps has more; in a window as narrow as a phone, 48.
    expect((await Rows.heights(page)).toSorted((a, b) => a - b)[0]).toBe(width > 600 ? 32 : 48);
    // Two sentences stand apart: on a plain screen the room between them had been two pixels (OR-14068).
    expect(await Rows.stop(page)).toBeGreaterThan(0.15);
    await Rail.open(page, 'go');
    uneven.push(...await Rows.uneven(page, 'the places lens'));
    await d.key('Escape');
    await d.talk();
    await d.click('.surface .portraits [data-subject="region__s2_merchant"] .portrait');
    uneven.push(...await Rows.uneven(page, 'a conversation'));
    // The job is asked after once told what the matter is (OR-423, OR-370).
    await d.pick(c => /how things are/.test(c.label), 'how things are');
    await d.pick(c => /^Ask about the rats in the corn-store/.test(c.label), 'the rats');
    uneven.push(...await Rows.uneven(page, 'a reply'));
    await d.away();
    await d.mode('j');
    uneven.push(...await Rows.uneven(page, 'the notes'));
    await page.keyboard.press('e'); await d.settle();
    await Rows.to(page, d, 'region__s2_u_store'); await Rows.to(page, d, 'region__s2_u_cellar');
    await d.pick(c => /light|Light/.test(c.label), 'a light');
    await Rows.to(page, d, 'region__s2_u_warren');
    await d.pick(c => c.id === 'region__s2_u_rats/0:Attack', 'the rats');
    for (let i = 0; i < 200 && !((await d.inspect()).combat?.ours); i++) { await page.waitForTimeout(30); }
    uneven.push(...await Rows.uneven(page, 'a fight'));
    expect(uneven).toEqual([]);
    expect(errors).toEqual([]);
  }, 400000);
});

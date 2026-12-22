/// <reference lib="dom" />
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Page } from 'playwright-core';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';

// One action system (the owner, 15 November): every control that changes the game references an action identity in
// the observation now (kyrieMono.inspect().observed), and no executable control stands outside it. Controls that only
// move attention or open a page are presentation (PRESENTATION below); anything else, without an observed identity, is
// a bypass, and fails here. KNOWN is the ratchet: controls still independently implemented, named so that no new one
// joins them, and to be emptied (it may only shrink).
interface Control { act: string | null; action: string | null; text: string }
class Census {
  static readonly presentation = new Set(['lens', 'lens-page', 'back', 'back-to-place', 'back-to-map', 'book', 'mode',
    'close', 'journey', 'map-nearer', 'map-further', 'map-here', 'map-place', 'map-unchoose', 'dismiss',
    'help', 'sheet', 'tab', 'details', 'unfold', 'explore', 'export', 'title', 'put-away-map', 'consider-aim',
    // A note of your own encyclopedia opened, its way back, and its place on the map (Notebook, OR-5141).
    'note', 'note-back', 'chart',
    // A place viewed on the map, and a thing or a riddle's words focused in a lens: attention (OR-62, OR-59); the
    // map's places turned a page (More places…, OR-152), as a lens's are.
    'map-view', 'focus', 'defocus', 'more-places',
    // The page's own instruments, named (test/small/page-controls: OR-94's allowed set).
    'lens-tile', 'likeness-still', 'way-row', 'ability', 'consider-item', 'change-companion', 'fight-log', 'dice',
    // Leaving the game for how a new one begins (Begin a new life, in the notes), as Back to the title is: the page's
    // own way out, nothing done in the game (the game left is kept until a new one begins: OR-160).
    'anew',
    // The game paused for its Options (OR-300): the engine's Options page opened over it (OpeningPages.options,
    // OR-382), nothing done in the game, as Back to the title is.
    'options',
    // The folded lenses' diamond (OR-1084): it takes the lenses up or folds them, as a lens's mark opens one; nothing
    // done in the game.
    'lenses',
    // The character's own page, the book where the journal is not earned (Rail.keep, OR-1685), opened as the book is.
    'keep']);
  // Independently implemented controls still standing, named so that no new one joins them; it may only shrink.
  static readonly known: string[] = [];
  static async controls(page: Page): Promise<{ controls: Control[]; observed: string[] }> {
    return page.evaluate(() => {
      const seen = (e: Element) => (e as HTMLElement).offsetParent !== null && !(e as HTMLButtonElement).disabled;
      const controls = [...document.querySelectorAll('button, a[href], [role="button"]')].filter(seen).map(e => ({
        act: e.getAttribute('data-act'), action: e.getAttribute('data-action'),
        text: (e as HTMLElement).innerText.replace(/\s+/g, ' ').trim().slice(0, 40) }));
      const mono = (window as unknown as { kyrieMono: { inspect(): { observed?: string[] } } }).kyrieMono;
      return { controls, observed: mono.inspect().observed ?? [] };
    });
  }
  // The controls that bypass: an act not in the observation, or a gameplay control (not presentation) with no act.
  static async bypassing(page: Page): Promise<string[]> {
    const { controls, observed } = await this.controls(page), have = new Set(observed);
    return controls.flatMap(c => {
      if (c.act) { return have.has(c.act) ? [] : [`act ${c.act} not observed (${c.text})`]; }
      return c.action && this.presentation.has(c.action) ? [] : [`${c.action ?? 'control'} has no action (${c.text})`];
    });
  }
}
describe.skipIf(!process.env.KYRIE_BROWSER)('every control references the observation', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => { site = await mkdtemp(join(tmpdir(), 'kyrie-contract-')); await SiteBuild.site(site, {}); browser = await MonoBrowser.launch(); }, 300000);
  afterAll(async () => { await browser?.close(); await rm(site, { recursive: true, force: true }); });
  it('holds in the scene, a talk, the map and the notes', async () => {
    const { page, driver, errors } = await MonoBrowser.page(browser, { width: 1280, height: 800 },
      { site, pointer: true, query: '?world=a1&origin=lost' });
    await page.waitForSelector('[data-mode="create"]', { timeout: 120000 });
    await page.click('[data-action="start"]');
    await page.waitForSelector('[data-mode="explore"]', { timeout: 60000 });
    await driver.settle();
    const found: Record<string, string[]> = { scene: await Census.bypassing(page) };
    await driver.mode('m'); await driver.settle();
    found.map = await Census.bypassing(page);
    await driver.mode('j'); await driver.settle();
    found.notes = await Census.bypassing(page);
    const all = Object.values(found).flat();
    expect(all.filter(x => !Census.known.some(k => x.includes(k)))).toEqual([]);
    expect(errors).toEqual([]);
    // And it sees a bypass when there is one: a control made for a screen's need, and a stale act.
    await driver.mode('m'); await driver.settle();
    await page.evaluate(() => {
      const mk = (attrs: Record<string, string>) => {
        const b = document.createElement('button'); b.textContent = 'x';
        for (const [k, v] of Object.entries(attrs)) { b.setAttribute(k, v); }
        document.body.append(b);
      };
      mk({ 'data-action': 'go-there-now' }); mk({ 'data-act': 'follow:no-such-aim' });
    });
    const caught = await Census.bypassing(page);
    expect(caught.some(c => c.startsWith('go-there-now has no action'))).toBe(true);
    expect(caught.some(c => c.includes('follow:no-such-aim not observed'))).toBe(true);
  }, 300000);
});

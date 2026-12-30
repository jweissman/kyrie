/// <reference lib="dom" />
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Page } from 'playwright-core';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';
import { FightSave } from './support/fight-save';

// The fight's rows in their own place, and its foes in their likenesses (the owner's play, 2 December: "the menu's
// action buttons were drawn over the enemy cards, so I didn't even realise they were pressable"; "the portraits/images
// on the foe cards were removed … These are very important"; OR-7163). On main, the field (bcbcc48d9) had hidden every
// foe's plate, set whose turn and the hand's own line ("Shoot with the dart: whom?", "More abilities") in one cell of
// the grid, one over the other, and drawn the reticle's row mark and chance over a card's words; on a phone the hand
// stood under a foe cut at the field's fold. At a desk's 1280 by 800 and a phone's 390 by 844, in the painted page, as
// the fight is first drawn, with a kind opened and while aiming: no box of the menu (a row, the hand's line)
// meets a foe's card, the telling or whose turn, each as much of it as is in view (what a box that scrolls hides is not
// drawn); every foe with a painting draws it, whole, inside its card.
const sizes = [[1280, 800], [390, 844]] as const;
const asked = !!process.env.KYRIE_BROWSER;

// What of a box is in view: its rectangle cut by every ancestor that clips or scrolls.
const seen = (page: Page) => page.evaluate(() => {
  const view = (e: Element) => {
    const r = e.getBoundingClientRect();
    let [l, t, rr, b] = [r.left, r.top, r.right, r.bottom];
    for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) {
      const s = getComputedStyle(a);
      if (s.overflowX === 'visible' && s.overflowY === 'visible') { continue; }
      const c = a.getBoundingClientRect();
      [l, t, rr, b] = [Math.max(l, c.left), Math.max(t, c.top), Math.min(rr, c.right), Math.min(b, c.bottom)];
    }
    return rr - l > 1 && b - t > 1 ? { l, t, r: rr, b } : undefined;
  };
  const shown = (e: Element) => getComputedStyle(e).visibility !== 'hidden' && getComputedStyle(e).display !== 'none';
  const say = (e: Element) => (e.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 36);
  const menu = [...document.querySelectorAll('.fight [data-slot="menu"] :is(.choice-row, button, .hand-say, .hand-note)')]
    .filter(e => shown(e) && !e.closest('.fighter'));
  const content = [...document.querySelectorAll('.fight :is(.fighter, .turn .now, .turn .fresh, .beat > *, .telling-head, .status)')].filter(shown);
  const hits: string[] = [];
  for (const m of menu) {
    const a = view(m);
    if (!a) { continue; }
    for (const c of content) {
      const b = view(c);
      if (b && a.l < b.r - 1 && b.l < a.r - 1 && a.t < b.b - 1 && b.t < a.b - 1) {
        hits.push(`"${say(m)}" over ${c.className || c.tagName} "${say(c)}"`);
      }
    }
  }
  // Each foe's plate: drawn, loaded or its letter, and in its card's box.
  const plates = [...document.querySelectorAll('.fight .foes .fighter')].map(card => {
    const face = card.querySelector('.face'), img = face?.querySelector('img');
    const f = face?.getBoundingClientRect(), c = card.getBoundingClientRect();
    const drawn = !!face && shown(face) && !!f && f.width >= 24 && f.height >= 24 && f.left >= c.left - .5
      && f.right <= c.right + .5 && f.top >= c.top - .5 && f.bottom <= c.bottom + .5;
    return `${say(card.querySelector('.n b')!)}: ${drawn ? img ? 'painted' : 'lettered' : 'not drawn'}`;
  });
  // How large each likeness is drawn, its plate's side in pixels (OR-7165).
  const sides = [...document.querySelectorAll('.fight .foes .fighter > .face')].map(f => Math.round(f.getBoundingClientRect().width));
  return { hits, plates, sides };
});

// Whether the last of what a selector names is wholly in view: inside the window and every box that clips it.
const inView = (page: Page, selector: string) => page.evaluate(sel => {
  const e = [...document.querySelectorAll(sel)].at(-1);
  if (!e) { return false; }
  const r = e.getBoundingClientRect();
  if (r.height < 1 || r.top < -1 || r.bottom > innerHeight + 1) { return false; }
  for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) {
    const st = getComputedStyle(a);
    if (st.overflowY === 'visible' && st.overflowX === 'visible') { continue; }
    const c = a.getBoundingClientRect();
    if (r.top < c.top - 1 || r.bottom > c.bottom + 1) { return false; }
  }
  return true;
}, selector);

describe('a fight\'s rows clear of its cards, its foes in their likenesses', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => {
    if (!asked) { return; }
    site = await mkdtemp(join(tmpdir(), 'kyrie-fight-clear-'));
    await SiteBuild.site(site, {});
    browser = await MonoBrowser.launch();
  }, 300000);
  afterAll(async () => { await browser?.close(); if (site) { await rm(site, { recursive: true, force: true }); } });

  for (const [width, height] of sizes) {
    it(`at ${width} by ${height}, first drawn, a kind opened and aiming`, async () => {
      if (!asked) { return; }
      const text = await FightSave.text(2, 3);
      const { page, driver: d, errors } = await MonoBrowser.page(browser, { width, height }, { site, query: '' });
      await page.waitForFunction(() => 'kyrieMono' in window);
      await page.evaluate(`window.kyrieMono.resume(${JSON.stringify(text)})`);
      await page.waitForSelector('[data-mode="explore"]', { timeout: 120000 });
      await d.settle();
      await d.pick(c => /^light:.*candle/.test(c.id), 'a candle');
      await page.waitForSelector('.fight .hand-menu > *', { timeout: 30000 });
      await d.engage('rounds');
      await d.settle(); await page.waitForTimeout(400);
      const states: Record<string, Awaited<ReturnType<typeof seen>>> = {};
      states.first = await seen(page);
      const row = (words: RegExp) => page.locator('.fight [data-slot="menu"] .choice-row', { hasText: words }).first();
      // What folds the rest of the hand: its own moves stand in it with no kind to open first (OR-11154).
      await row(/^(Abilities|Spells|More)/).click(); await page.waitForTimeout(400);
      states.kind = await seen(page);
      // Left by the × in the page's corner, as a talk is: no row of the hand (OR-13469).
      await page.locator('[data-control="page-away"]').click(); await page.waitForTimeout(400);
      await page.locator('.fight .hand-menu .choice-row').first().click(); await page.waitForTimeout(600);
      expect(await page.locator('.fight .fighter.target').count()).toBeGreaterThan(0);
      states.aiming = await seen(page);
      // A blow struck at the first: on a wide screen the log stands at its newest, the latest line of the telling in
      // its view (it had stayed at round 1, the last blows and the fight's end under its fold: OR-7161).
      // On a phone the log is under the foes, a scroll away: the newest lines stand between the foes and whose turn
      // instead (FightStage.Fresh, OR-7160), the log's copy of them not drawn (OR-8004). Either way the latest line is
      // read without scrolling.
      const latest = width >= 900 ? '.fight .beat .told.latest' : '.fight .turn .fresh .told.latest';
      await page.locator('.fight .hand-menu .choice-row').first().click();
      await page.waitForSelector(latest, { timeout: 30000 });
      await d.settle(); await page.waitForTimeout(600);
      expect(await inView(page, latest)).toBe(true);
      states.blow = await seen(page);
      // Let the fight go on to its end: how it ended and what it cost in view before the way on (OR-7160 at 390,
      // OR-7161 at 1280).
      for (let i = 0; i < 80 && !await page.locator('.fight [data-region="aftermath"]').count(); i++) {
        if (await page.locator('.fight .hand-menu .choice-row').count()) { await d.key('t'); } else { await page.waitForTimeout(200); }
      }
      await d.settle(); await page.waitForTimeout(600);
      expect(await inView(page, width >= 900 ? '.fight .beat .aftermath' : '.fight .turn .fresh .aftermath')).toBe(true);
      states.ended = await seen(page);
      for (const [state, s] of Object.entries(states)) {
        expect({ state, hits: s.hits }).toEqual({ state, hits: [] });
        // The banshees of the long gallery each have a painting: each drawn, none hidden.
        // Painted where the paintings are (a checkout without assets/ draws the plate's letter in its place: the plate
        // still drawn, never hidden).
        expect({ state, hidden: s.plates.filter(p => p.endsWith('not drawn')) }).toEqual({ state, hidden: [] });
        expect(s.plates.length).toBe(3);
        // The likeness the card's first thing (the owner, 2 December: the pictures "are very important"; a 48 px plate
        // had not carried them: OR-7165): three foes' plates at least 96 px on a desk; on a phone 30, the close-set
        // likeness that leaves the hand its three rows (OR-8306, closed 13 December: 56 had been this bound before it,
        // unread here while the newest line failed first, OR-8749).
        expect({ state, small: s.sides.filter(w => w < (width >= 900 ? 96 : 30)) }).toEqual({ state, small: [] });
      }
      expect(errors).toEqual([]);
      await page.close();
    }, 300000);
  }
});

// The owner's play of 3 December, after the above had passed (OR-7360): "combat still has overlapping menu action items
// and enemy cards (the enemy cards are way too large, and they cut the enemy portrait a bit strangely)". The spec above
// had looked at 1280 by 800 and 390 by 844 alone, at three foes, and asked only that a plate be drawn inside its
// card: each foe's card had been two of the field's tracks wide (600 px at 1440 by 900, the field's --cols: 2) and its
// painting enlarged past its plate (a scale of 1.15), the wolf's tail and the banshee's crown cut. At a laptop's and a
// desk's sizes besides, and a phone's, against one, three and five, as first drawn, a kind opened and aiming: no box of
// the menu meets a card or the words beside it; on a wide screen no foe's card wider than two fifths of the page, the
// side the foes hold (DR-482; it had been 26rem, when a card was a row among others); every painting the size of its
// plate, but the third of a kind, which stands a third closer at most (three of one kind have one plate), with the
// middle of the painting (a beast's body, a sitter's face) in view in each; the chance of a blow, while aiming, over no
// plate and no word of its card.
const more = [[1440, 900], [1536, 864], [1920, 1080], [1280, 720], [1280, 800], [390, 844]] as const;
const plates = (page: Page) => page.evaluate(() => {
  const box = (e: Element) => e.getBoundingClientRect();
  const meets = (a: DOMRect, b: DOMRect) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1
    && b.top < a.bottom - 1;
  const faults: string[] = [], wide = innerWidth >= 900 && innerWidth > innerHeight;
  for (const card of document.querySelectorAll('.fight .fighter')) {
    const name = (card.querySelector('.n b')?.textContent ?? '').trim(), c = box(card);
    if (wide && c.width > .4 * innerWidth) { faults.push(`${name}: a card ${Math.round(c.width)} px wide`); }
    const face = card.querySelector('.face'), img = face?.querySelector('img');
    if (face && img && img.naturalWidth) {
      const f = box(face), i = box(img), st = getComputedStyle(img);
      // One of the company has for a place what their figure takes of its picture, a neighbour's shoulder before or
      // behind it (Stances, DR-610): a fifth of the picture at the least, and their face always in it.
      const near = i.width / f.width, together = face.matches('.together .figure'), edge = together ? .42 : .35;
      if (st.transform !== 'none' || near < .99 || near > (together ? 5 : 1.34)) {
        faults.push(`${name}: the painting ${near.toFixed(2)} times its plate (${st.transform})`);
      }
      // What of the painting is in view, as a fraction of it, by its fit, where it is held and how close it stands.
      const [w, h] = [img.naturalWidth, img.naturalHeight], k = st.objectFit === 'contain'
        ? Math.min(i.width / w, i.height / h) : Math.max(i.width / w, i.height / h);
      const [px, py] = st.objectPosition.split(' ').map(v => parseFloat(v) / 100);
      const left = i.left + (i.width - w * k) * px!, top = i.top + (i.height - h * k) * py!;
      const seen = { l: (f.left - left) / (w * k), r: (f.right - left) / (w * k),
        t: (f.top - top) / (h * k), b: (f.bottom - top) / (h * k) };
      if (seen.l > edge || seen.r < 1 - edge || seen.t > (near > 1.01 ? .2 : .12) || seen.b < .45) {
        faults.push(`${name}: the painting's middle cut (${['l', 'r', 't', 'b'].map(e => seen[e as 'l'].toFixed(2)).join(' ')})`);
      }
    }
    const chance = card.querySelector('.chance');
    if (chance && getComputedStyle(chance).display !== 'none') {
      const a = box(chance);
      for (const other of card.querySelectorAll(':scope > .face, .n b, .hurt, .hp, .intent')) {
        if (meets(a, box(other))) { faults.push(`${name}: "${chance.textContent}" over ${other.className || other.tagName}`); }
      }
    }
  }
  return faults;
});
describe('a fight\'s cards at a laptop\'s, a desk\'s and a phone\'s sizes (OR-7360)', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => {
    if (!asked) { return; }
    site = await mkdtemp(join(tmpdir(), 'kyrie-fight-cards-'));
    await SiteBuild.site(site, {});
    browser = await MonoBrowser.launch();
  }, 300000);
  afterAll(async () => { await browser?.close(); if (site) { await rm(site, { recursive: true, force: true }); } });
  for (const foes of [1, 3, 5]) {
    it(`against ${foes}, first drawn, a kind opened and aiming`, async () => {
      if (!asked) { return; }
      const text = await FightSave.text(2, foes);
      const { page, driver: d, errors } = await MonoBrowser.page(browser, { width: 1440, height: 900 }, { site, query: '' });
      await page.waitForFunction(() => 'kyrieMono' in window);
      await page.evaluate(`window.kyrieMono.resume(${JSON.stringify(text)})`);
      await page.waitForSelector('[data-mode="explore"]', { timeout: 120000 });
      await d.settle();
      await d.pick(c => /^light:.*candle/.test(c.id), 'a candle');
      await page.waitForTimeout(400);
      if (!await page.locator('.fight').count()) { await d.pick(c => /:Attack$/.test(c.id) && !c.id.startsWith('exit:'), 'the attack'); }
      await page.waitForSelector('.fight .hand-menu > *', { timeout: 30000 });
      await d.engage('rounds');
      const faults: string[] = [];
      const look = async (state: string) => {
        for (const [width, height] of more) {
          await page.setViewportSize({ width, height }); await d.settle(); await page.waitForTimeout(250);
          const s = await seen(page), at = `${width}x${height} ${state}`;
          faults.push(...s.hits.map(h => `${at}: ${h}`), ...s.plates.filter(p => p.endsWith('not drawn')).map(p => `${at}: ${p}`),
            ...(await plates(page)).map(f => `${at}: ${f}`));
        }
        await page.setViewportSize({ width: 1440, height: 900 }); await d.settle(); await page.waitForTimeout(250);
      };
      await look('first drawn');
      const row = (words: RegExp) => page.locator('.fight [data-slot="menu"] .choice-row', { hasText: words }).first();
      if (await row(/^(Abilities|Spells)/).count()) {
        await row(/^(Abilities|Spells)/).click(); await page.waitForTimeout(400);
        await look('a kind opened');
        await page.locator('[data-control="page-away"]').click(); await page.waitForTimeout(400);
      }
      // Aiming, where the blow asks whom (against one it is struck at once).
      await page.locator('.fight .hand-menu .choice-row').first().click(); await page.waitForTimeout(600);
      if (foes > 1) {
        expect(await page.locator('.fight .fighter.target').count()).toBeGreaterThan(0);
        await look('aiming');
      }
      expect(faults).toEqual([]);
      expect(errors).toEqual([]);
      await page.close();
    }, 300000);
  }
});


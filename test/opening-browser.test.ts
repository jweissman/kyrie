/// <reference lib="dom" />
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Page } from 'playwright-core';
import { SiteBuild } from '../src/cli/site-build';
import { Origins } from '../src/world/origins';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { Typography } from '../src/presentation/typography';
import { MonoBrowser } from './support/mono-browser';
import { Identity } from '../src/presentation/identity';
import { MonoDriver } from './support/mono-driver';
import { Rail } from './support/rail';
import { SetOut } from './support/set-out';

// The opening and the choice of a life (Mission 18's A3 and A6), and the stage held inside the screen (A1). The studio
// mark plays when asked for (automation is otherwise spared it, and so is one who asks for less motion), its name set
// beneath it, and any key goes straight to the ways in under the game's name; a tap or a click that skips does only
// that, though it lands where Begin is about to be; another name asked for by the address is shown instead, and keeps
// to one line on a phone; the gold mark about the ways in closes on the name of the one pointed at;
// creation asks first who you are (why you came is the world's to give), shows no likeness of you until it is asked how
// you present, and goes on by Continue, the chosen card's rules behind Details; and at a desktop's size, a tablet's
// either way up and a phone's, creation and the world map are the whole screen and a place's stage stays inside it,
// keeping its margins where there is room for them, and the page itself never scrolls.
class Stage {
  // Held where the mouse is: down, as long as a hold takes, up.
  static async held(page: Page, at: { x: number; y: number }) {
    await page.mouse.move(at.x, at.y); await page.mouse.down(); await page.waitForTimeout(800); await page.mouse.up();
  }
  static bounds(page: Page) {
    return page.evaluate(() => {
      const f = document.querySelector('.frame')!.getBoundingClientRect();
      const doc = document.scrollingElement!;
      return { inside: f.left >= 0 && f.top >= 0 && f.right <= innerWidth && f.bottom <= innerHeight,
        margin: Math.round(Math.min(f.left, innerWidth - f.right)),
        scrolls: doc.scrollHeight > innerHeight || doc.scrollWidth > innerWidth };
    });
  }
  // The ways in as drawn: each one's box, which is marked (aria-current), and whether its own mark is gold; and what it
  // says (each says one thing: no row writes out "In a new tab" beside its name, the owner, 15 November).
  // settled: once the letters' face has come and the title has stood still a moment.
  static async ways(page: Page, settled = false) {
    if (settled) { await page.evaluate(() => document.fonts.ready.then(() => new Promise(r => setTimeout(r, 400)))); }
    // The title's rows: the ways in, then Options and the encyclopedia (OR-382: all of them the engine's).
    return page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.title-menu .way-in')].map(w => {
      const r = w.getBoundingClientRect(), mark = getComputedStyle(w.querySelector('.row-mark')!).backgroundColor;
      return { way: w.dataset.way, said: w.textContent ?? '', box: [r.x, r.y, r.width, r.height].map(Math.round).join(','),
        marked: w.getAttribute('aria-current') === 'true', gold: /242, 189, 76/.test(mark) };
    }));
  }
  // The title's sky as drawn: each layer's light, place and size, and how many of its animations run without end; and
  // the embers going up through it (IG-14), a field drawn on one canvas (OR-2224), no animation of the stylesheet's.
  static sky(page: Page) {
    return page.evaluate(() => {
      const layers = [...document.querySelectorAll<HTMLElement>('.title-sky > *')].map(l => {
        const c = getComputedStyle(l);
        return [c.backgroundImage, c.opacity, c.transform, c.fill].join(' ');
      });
      const running = document.getAnimations().filter(a => {
        const target = (a.effect as KeyframeEffect | null)?.target;
        return target instanceof Element && !!target.closest('.title-sky, .ambient')
          && a.effect?.getTiming().iterations === Infinity;
      }).length;
      const animated = document.getAnimations().filter(a => {
        const target = (a.effect as KeyframeEffect | null)?.target;
        return target instanceof Element && target.closest('.motes') && a.effect?.getTiming().iterations === Infinity;
      }).length;
      const embers = { canvases: document.querySelectorAll('.motes canvas').length, animated };
      return { layers, running, embers };
    });
  }
  // Where the opening has got to, and where Begin's middle is (laid out though not yet shown).
  static begin(page: Page) {
    return page.evaluate(() => {
      const r = document.querySelector('[data-action="begin"]')!.getBoundingClientRect();
      return { beat: document.querySelector('.title-page')!.className.replace(/^.*beat-/, ''),
        x: r.x + r.width / 2, y: r.y + r.height / 2 };
    });
  }
  // Where the opening was when the finger went down, seen before the page's own listeners (which stop a press that
  // skips): the dark between the mark and the title is 400 ms, and a tap meant for it can land as the title comes up.
  static async pressedAt(page: Page) {
    await page.addInitScript(() => window.addEventListener('pointerdown', () => {
      (window as unknown as { pressedAt: string }).pressedAt = document.querySelector('.title-page')?.className
        .replace(/^.*beat-/, '') ?? 'ident';
    }, true));
    await page.reload({ waitUntil: 'commit' });
  }
  // Where the name falls, and the screen's width.
  static mark(page: Page) {
    return page.evaluate(() => {
      const r = document.querySelector('.title-menu .mark')!.getBoundingClientRect();
      return { left: Math.round(r.left), right: Math.round(r.right), width: innerWidth };
    });
  }
  // The scene held to the screen at each of two sizes by one life: in creation, in play and on the map.
  static async whole(browser: Awaited<ReturnType<typeof MonoBrowser.launch>>, site: string, sizes: [number, number][]) {
    const touch = sizes[0]![0] < 900, [w, h] = sizes[0]!;
    const { page, errors, driver } = await MonoBrowser.page(browser, { width: w, height: h }, { site, pointer: touch,
      query: '?world=kite' });
    const each = async () => {
      const said: Record<string, Awaited<ReturnType<typeof Stage.bounds>>> = {};
      for (const [width, height] of sizes) {
        await page.setViewportSize({ width: width!, height: height! });
        await page.evaluate(() => new Promise(r => requestAnimationFrame(() => setTimeout(r, 300))));
        said[`${width}x${height}`] = await Stage.bounds(page);
      }
      return said;
    };
    await page.waitForSelector('[data-mode="create"]', { timeout: 120000 });
    const creating = await each();
    await SetOut.now(page);
    await page.waitForSelector('[data-mode="explore"]', { timeout: 60000 });
    // Play begins in the town (Mission 20's amendment 1); the map raised over it, earned (OR-1245).
    const playing = await each();
    await Rail.earn(page);
    await page.keyboard.press('m');
    await page.waitForSelector('.world-page.scale-board', { timeout: 60000 });
    const mapped = await each();
    // Creation is the whole screen, as the title is (OWN-14: no window frame), and so are the world map (the owner,
    // 5 November: edge to edge) and a place entered.
    const whole = { inside: true, margin: 0, scrolls: false };
    for (const at of [creating, mapped, playing]) {
      expect(Object.values(at)).toEqual(sizes.map(() => whole));
    }
    expect([errors, driver.pointer]).toEqual([[], touch]);
    await page.close();
  }
  // The keys alone, as a player at a keyboard finds the title: New game is lit, so Enter held begins, whether the title
  // is still coming up or has come (M22: the reveal swallowed the press, and after it nothing had the keys' focus).
  static readonly begun = ['reveal: begin', 'ready: begin'];
  static async keyed(browser: Awaited<ReturnType<typeof MonoBrowser.launch>>, site: string) {
    const { page, errors } = await MonoBrowser.page(browser, { width: 1280, height: 800 }, { site, query: '?ident' });
    const begun: string[] = [];
    for (const beat of ['reveal', 'ready'] as const) {
      if (begun.length) { await page.reload(); }
      await page.waitForSelector(`.beat-${beat}`, { timeout: 30000 });
      await page.keyboard.down('Enter'); await page.waitForTimeout(800); await page.keyboard.up('Enter');
      // New game asks first how the game begins (OR-120): a hold begins at that choice.
      await page.waitForSelector('[data-mode="begin"]', { timeout: 20000 }).catch(() => undefined);
      begun.push(`${beat}: ${await page.getAttribute('[data-mode]', 'data-mode')}`);
    }
    await page.close();
    return errors.length ? [...begun, ...errors] : begun;
  }
}

describe.skipIf(!process.env.KYRIE_BROWSER)('the opening and the choice of a life', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => {
    site = await mkdtemp(join(tmpdir(), 'kyrie-opening-'));
    await SiteBuild.site(site, {});
    browser = await MonoBrowser.launch();
  }, 300000);
  afterAll(async () => { await browser?.close(); await rm(site, { recursive: true, force: true }); });

  it('plays the studio mark when asked, a stray key passing it by and Escape going straight to the ways in', async () => {
    const { page, errors } = await MonoBrowser.page(browser, { width: 1440, height: 900 }, { site, query: '?ident' });
    await page.waitForSelector('.ident', { timeout: 30000 });
    // The studio's stab is the wizard and the ring of names about him (OR-11139).
    expect([await page.locator('.ident .game-figure').count(), await page.locator('.ident .ring').count()]).toEqual([1, 1]);
    expect(await page.locator('[data-action="begin"]').isVisible()).toBe(false);
    // A stray key leaves the mark playing (PA-01: it is skipped on purpose only); Escape skips it.
    await page.keyboard.press('Space');
    await page.waitForTimeout(150);
    expect(await page.locator('.ident').count()).toBe(1);
    await page.keyboard.press('Escape');
    await page.waitForSelector('.ident', { state: 'detached', timeout: 5000 });
    expect(await page.locator('[data-action="begin"]').isVisible()).toBe(true);
    const named = [await page.getAttribute('.mark', 'aria-label'), await page.title()];
    expect(named).toEqual([Identity.spoken(), Identity.spoken()]);
    // The way pointed at is lit at once, no way moving or changing size to show it (TO-01: no moving double box, no
    // jumping indicators, no shifting geometry), and in no gold (IG-15: gold is the followed step's). The sky behind
    // answers nothing the hand does (IG-11): nothing in it runs and its light is the same; the embers go up through
    // it by their own drift (IG-14), the same before and after.
    const before = await Stage.ways(page, true), sky = await Stage.sky(page);
    // Options is the engine's rail at the corner now, no way in (OR-4850): the way pointed at is the last of the rows.
    const last = before.at(-1)!.way!;
    await page.hover(`.title-menu .way-in[data-way="${last}"]`); await page.waitForTimeout(400);
    const after = await Stage.ways(page);
    expect(after.filter(w => w.marked).map(w => w.way)).toEqual([last]);
    expect([after.filter(w => w.gold), before.filter(w => /new tab/i.test(w.said))]).toEqual([[], []]);
    expect(after.map(w => w.box)).toEqual(before.map(w => w.box));
    // The embers one field on one canvas, carried in its wind (OR-1803, OR-2224).
    expect([sky.running, sky.embers, await Stage.sky(page)]).toEqual([0, { canvases: 1, animated: 0 }, sky]);
    expect(errors).toEqual([]);
    await page.close();
  }, 120000);

  it('lets a tap that skips the mark do nothing else, and a press on Play once it is coming up begin', async () => {
    const { page, errors } = await MonoBrowser.page(browser, { width: 1024, height: 1366 },
      { site, pointer: true, query: '?ident' });
    await Stage.pressedAt(page);
    const tapped: string[] = [];
    // The title cut to whole, no dark beat between the mark and it (OR-4852, 7bd2af995).
    for (const [beat, how] of [['ident', 'tap'], ['reveal', 'tap'], ['reveal', 'hold']] as const) {
      // Watched from the page's first frame, as a player sees it, not from its load: the mark is in the page.
      if (tapped.length) { await page.reload({ waitUntil: 'commit' }); }
      // As the beat is drawn, not at the next look for it: the dark between the mark and the title is 400 ms, and a
      // look for it by frames had missed it under load.
      await page.waitForFunction(b => !!document.querySelector(`.beat-${b}`), beat, { polling: 10, timeout: 30000 });
      const begin = await Stage.begin(page);
      await (how === 'hold' ? Stage.held(page, begin) : page.touchscreen.tap(begin.x, begin.y));
      await page.waitForSelector('.beat-ready, [data-mode="begin"]', { timeout: 120000 });
      await page.waitForTimeout(600);
      tapped.push(`${await page.evaluate(() => (window as unknown as { pressedAt?: string }).pressedAt ?? 'none')} ${how}: ${
        await page.getAttribute('[data-mode]', 'data-mode')}`);
    }
    // A tap that skips the mark or the dark after it does only that: the title, Play not pressed (the click it would
    // make is the skip's, TitlePage.swallow). Once Play is coming up, a press on it is Play, at once, tapped or held
    // (the owner, 6 November: New game in one click; 23 November, OR-169: no long presses).
    expect(tapped[0]).toBe('ident tap: title');
    expect(tapped.filter(t => /^ident /.test(t) !== t.endsWith(': title'))).toEqual([]);
    expect(tapped.slice(1).map(t => t.replace(/^(reveal|ready) /, ''))).toEqual(['tap: begin', 'hold: begin']);
    // The keys skip the studio's mark by Escape alone (a stray key no more than a stray touch: the owner, 17 November).
    await page.reload(); await page.waitForSelector('.beat-ident', { timeout: 30000 });
    await page.keyboard.press('Escape');
    await page.waitForSelector('.beat-ready', { timeout: 5000 });
    const begin = await Stage.begin(page);
    await Stage.held(page, begin);
    await page.waitForSelector('[data-mode="begin"]', { timeout: 120000 });
    expect(errors).toEqual([]);
    await page.close();
  }, 240000);

  it('begins at a held Enter', async () => expect(await Stage.keyed(browser, site)).toEqual(Stage.begun), 120000);
  it('shows the names the address asks for, and spares one who asks for less motion the mark', async () => {
    const { page, errors } = await MonoBrowser.page(browser, { width: 390, height: 844 },
      { site, pointer: true, query: '?ident&name=Seven%20Lamps' });
    // The stab names the game asked for in the wizard's ring (OR-11139).
    await page.waitForSelector('.ident', { timeout: 30000 });
    expect(await page.textContent('.ident .ring')).toContain('SEVEN LAMPS');
    await page.touchscreen.tap(30, 30);
    await page.waitForSelector('.ident', { state: 'detached', timeout: 5000 });
    // The title's name in lower case with its stop, heroic (the owner, 17 December, OR-8688).
    expect([await page.textContent('.title-menu .mark'), await page.title()]).toEqual(['seven lamps.', 'Seven Lamps']);
    const mark = await Stage.mark(page);
    expect(mark.left >= 0 && mark.right <= mark.width).toBe(true);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.reload();
    await page.waitForSelector('[data-action="begin"]', { timeout: 30000 });
    expect(await page.locator('.ident').count()).toBe(0);
    expect(errors).toEqual([]);
    await page.close();
  }, 120000);

  // Why you have come is not asked: the world gives it, as where the life begins (the owner, 17 November: diegetic
  // starting circumstances, not an origin quest picked from a list); creation begins with who you are.
  // In a country other than the reference game's (kite), which had asked your people first of all: the peoples offered
  // are those who have sat (DR-487), and with one alone the stars you were born under are what is asked next.
  it('begins a life with who you are, not why you came, with no likeness of you, and goes back and on as the engine keeps it', async () => {
    const { page, errors } = await MonoBrowser.page(browser, { width: 1180, height: 820 }, { site, query: '?world=kite' });
    const at = () => page.getAttribute('.creation', 'data-page');
    // Creation in the country the address names (New Game's own way to it, how the game begins, is
    // test/set-out-now-browser's: it makes a life in the reference country, which asks no people).
    await page.waitForSelector('[data-mode="create"]', { timeout: 120000 });
    expect(await page.textContent('.ask')).not.toMatch(/^Why have you come/);
    // How one presents first, the one step a press takes (the steps in the order of their weight: d39fec89d); then the
    // stars, the first step that is held.
    expect(await at()).toBe('presenting');
    await MonoDriver.enter(page, '.composed-rows [data-option]:not([data-option="more"]):not(:disabled) >> nth=0');
    await page.waitForFunction(() => document.querySelector('.creation')?.getAttribute('data-page') === 'sign');
    // A sign held is chosen and the page goes on; Escape goes back to it, its choice still marked (PA-04: where the
    // making stands is the engine's).
    await MonoDriver.enter(page, '[data-option="sign_ship"]');
    await page.waitForFunction(() => document.querySelector('.creation')?.getAttribute('data-page') !== 'sign');
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => document.querySelector('.creation')?.getAttribute('data-page') === 'sign');
    expect(await page.getAttribute('[data-option="sign_ship"]', 'aria-current')).toBe('true');
    expect(await page.locator('.creation img').count()).toBe(0);
    // The life chosen so far gathers in the corner as its emblems, a hero's calling the first of them.
    for (const row of ['sign_ship', 'hero', 'warrior']) {
      const from = await at();
      await MonoDriver.enter(page, `[data-option="${row}"]`);
      await page.waitForFunction(p => document.querySelector('.creation')?.getAttribute('data-page') !== p, from);
    }
    expect(await page.locator('.signature svg').count()).toBeGreaterThan(0);
    expect(errors).toEqual([]);
    await page.close();
  }, 240000);

  // Set out, a new game opens on its opening (OWN-17), asked for here as automation is otherwise spared it: the way in
  // over the whole screen, nothing of play on it; the origin's chapter, small and gold; why you came, then by a key or
  // a touch, once the way on has appeared, the way in, naming the town; whoever is met on the road, answered; and one
  // Go on, into the first place, which tells neither, nor your aim, which the opening has just told. Where motion is
  // unwanted, the way on is there at once.
  it.each([[1440, 900, 'kin', false], [390, 844, 'wanderer', true]] as [number, number, string, boolean][])(
    'at %i by %i sets out into the opening of %s, and goes on into the place', async (width, height, origin, touch) => {
      const { page, errors, driver } = await MonoBrowser.page(browser, { width, height }, { site, pointer: touch,
        query: `?world=kite&opening&origin=${origin}` });
      if (touch) { await page.emulateMedia({ reducedMotion: 'reduce' }); }
      await page.waitForSelector('[data-mode="create"]', { timeout: 120000 });
      // The circumstance named by the address (a tester's way in: the world gives it otherwise).
      await SetOut.now(page);
      await page.waitForSelector('[data-mode="prologue"]', { timeout: 120000 });
      // Each page goes on only by its one Continue, at a press (the owner, 16 November: some sign that input is wanted;
      // nothing by itself, nor at a touch anywhere else; 23 November, OR-169: no long presses, it had been held).
      const first = (await page.textContent('[data-id="beat"]'))!;
      expect(await page.locator('.aside, .place-foot, .on-pane, [data-action="choice"]')
        .count()).toBe(0);
      expect((await Stage.bounds(page)).margin).toBe(0);
      const on = async (action: string) => {
        await page.waitForSelector(`[data-action="${action}"]`, { state: 'visible' });
        await page.waitForTimeout(touch ? 400 : 1500);
        await driver.click(`[data-action="${action}"]`);
      };
      // Left a while, it stays; touched on its words, away from the Continue, it stays; pressed at its Continue, on.
      await page.waitForSelector('[data-action="beat"]', { state: 'visible' });
      await page.waitForTimeout(touch ? 600 : 2500);
      expect(await page.textContent('[data-id="beat"]')).toBe(first);
      await page.click('[data-id="beat"]'); await page.waitForTimeout(touch ? 600 : 1500);
      expect(await page.textContent('[data-id="beat"]')).toBe(first);
      await on('beat');
      // The way in names the town the place is in.
      const second = (await page.textContent('[data-id="beat"]'))!, town = (await driver.inspect()).path!
        .find(p => p.kind === 'settlement')!.name;
      expect([second !== first, second.includes(Typography.curl(town))]).toEqual([true, true]);
      const title = (await Origins.load(NodeBundleSource.shared)).find(o => o.manifest.id === origin)!.manifest.title;
      expect(await page.textContent('[data-id="chapter"]')).toBe(Typography.curl(title));
      // Then whoever is met on the road (the owner, 7 November), with no way on until they are answered, by one of
      // play's own choices or its digit; then what came of it, and Continue.
      await on('beat');
      await page.waitForSelector('[data-id="meeting"]');
      expect(await page.locator('[data-action="go-on"]').count()).toBe(0);
      await page.waitForSelector('[data-action="answer"]', { state: 'visible' });
      if (touch) { await driver.click('li:first-child > [data-action="answer"]'); } else { await page.keyboard.press('1'); }
      // What came of it, and Continue: the first aim is the log's note, said on no page of the opening (the
      // notices to the log, test/features/interface/notices-to-the-log.pin).
      await on('go-on');
      await page.waitForSelector('[data-mode="explore"]', { timeout: 30000 });
      // The place opens without the chapter, either beat (not even the way in's first sentence) or the aim.
      expect(await page.locator('.place-name .chapter, [data-id="aim"]').count()).toBe(0);
      const place = (await page.textContent('.world-page .focus'))!, opens = (t: string) => /^.*?[.!?](?=\s|$)/.exec(t)?.[0] ?? t;
      expect([place.includes(opens(first)), place.includes(opens(second)), place.includes('looking for work')])
        .toEqual([false, false, false]);
      // The character in reach, by their face in the party's aside, and the page their aims are kept on, by the aim
      // (OR-1685, OR-1880, DR-389).
      await Rail.aside(page, true);
      expect(await page.locator('.aside-lead button.aside-who').count()).toBe(1);
      expect(await page.locator(Rail.book).count()).toBe(1);
      expect(errors).toEqual([]);
      await page.close();
    }, 240000);

  // The scene first (amendment 6, A): a place is the whole screen, its painting edge to edge and what is told over it;
  // ?scene=split keeps the bounded stage it replaced. Never a page that scrolls. Two lives, not four (a world begun is
  // most of a case's cost): a desk's two sizes by the mouse, a tablet's and a phone's by touch, each life measured at
  // both of its sizes in creation, in play and on the map, the screen turned between them as a tablet is.
  it.each([[[1440, 900], [1180, 820]], [[820, 1180], [390, 844]]] as [number, number][][])(
    'at %p and %p holds the scene to the screen, the page still', (...sizes) => Stage.whole(browser, site, sizes),
    240000);
});


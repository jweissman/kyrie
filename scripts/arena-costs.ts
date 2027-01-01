#!/usr/bin/env bun
import { resolve } from 'node:path';
import { type Browser, chromium, type Page } from 'playwright-core';
import { HallLedger } from '../web/effects/hall-ledger';

// What a part was told to have taken, in milliseconds.
interface Said { is: string; thread: number; card: number; gone: boolean }
type Point = readonly [number, number];
// What of an arena's sheet tells where its tree and its water are.
interface Hall { box: readonly [number, number, number, number]; water: readonly [{ at: readonly Point[] }];
  overhead: readonly [{ beneath: readonly Point[] }] }

// What each part of the hall's picture costs (OR-14214), in about a minute, of a site that is built, as its own page
// says under F: `bun scripts/arena-costs.ts [--site=out/site] [--keep]`. A card's word for one frame has its waiting
// in it, which is less the more there is to do: so each part is drawn 25 times over, and then 75, and what is more is
// shared out. Each part's cost is that of the dearest of four places. --keep writes it where the page has it from. Run
// it with nothing else going.
class ArenaCosting {
  private static readonly over = [25, 75] as const;
  private static readonly sizes: readonly Point[] = [[1622, 1138], [2560, 1440]];
  private static readonly kept = resolve(import.meta.dir, '../web/effects/hall-costs.json');
  private static option(name: string): string | undefined {
    return process.argv.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3);
  }
  static async run(): Promise<void> {
    const site = resolve(this.option('site') ?? 'out/site');
    const serve = Bun.serve({ port: 0, fetch: this.answered.bind(this, site) });
    const browser = await chromium.launch({ executablePath: this.option('chromium'),
      args: ['--enable-gpu', '--use-angle=gl', '--ignore-gpu-blocklist', '--enable-gpu-rasterization'] });
    try { await this.told(browser, `http://localhost:${serve.port}/arenas/`); } finally {
      await browser.close();
      await serve.stop(true);
    }
  }
  // The page's clock is as fine as it can be where nothing else can look into it.
  private static async answered(site: string, { url }: Request): Promise<Response> {
    const file = Bun.file(site + new URL(url).pathname.replace(/\/$/, '/index.html'));
    return await file.exists() ? new Response(file, { headers: { 'Cross-Origin-Opener-Policy': 'same-origin',
      'Cross-Origin-Embedder-Policy': 'require-corp' } }) : new Response('', { status: 404 });
  }
  private static async told(browser: Browser, url: string): Promise<void> {
    const all: Map<string, Said>[] = [];
    for (const size of this.sizes) { all.push(await this.sized(browser, url, size)); }
    const kept: Record<string, number[]> = {};
    for (const [name, { is }] of Object.entries(HallLedger.parts)) {
      const [one, two] = all.map(a => a.get(is));
      kept[name] = [one?.thread ?? 0, one?.card ?? 0, two?.card ?? 0].map(n => Math.round(n * 1000) / 1000);
    }
    const whole = [0, 1, 2].map(i => Object.values(kept).reduce((n, k) => n + k[i]!, 0).toFixed(2));
    console.table(Object.fromEntries(Object.entries(kept).map(([name, [thread, card, large]]) =>
      [name, { thread, card, large }])));
    console.log(`all of them, each in its dearest place: thread ${whole[0]}, card ${whole[1]}, and ${whole[2]} large`);
    if (!process.argv.includes('--keep')) { return; }
    const rows = Object.entries(kept).map(([name, costs]) => `  "${name}": [${costs.join(', ')}]`);
    await Bun.write(this.kept, `{\n${rows.join(',\n')}\n}\n`);
  }
  private static async sized(browser: Browser, url: string, [width, height]: Point): Promise<Map<string, Said>> {
    const page = await browser.newPage({ viewport: { width, height } }), most = new Map<string, Said>();
    page.on('pageerror', e => { console.error(e.message); });
    await page.goto(url);
    await page.waitForTimeout(4000);
    for (const key of ['x', 'f']) { await page.keyboard.press(key); await page.waitForTimeout(600); }
    // Told of no part while the plain painter has it: until the card has it, or for good where there is none.
    await page.locator('.arena-costs tr[data-card]').first().waitFor({ timeout: 15_000 });
    for (const go of [undefined, this.whole.bind(this), this.near.bind(this, 'tree'), this.near.bind(this, 'water')]) {
      await go?.(page);
      for (const s of await this.parts(page)) {
        const was = most.get(s.is) ?? s;
        most.set(s.is, { ...s, thread: Math.max(was.thread, s.thread), card: Math.max(was.card, s.card) });
      }
    }
    await page.close();
    return most;
  }
  // The whole of the arena, by its name.
  private static async whole(page: Page): Promise<void> {
    await page.locator('.arena-choice button').first().evaluate(b => { (b as HTMLElement).click(); });
    await page.waitForTimeout(1000);
  }
  // Its great tree or its water drawn near, with the wheel over it, from the whole of it.
  private static async near(what: 'tree' | 'water', page: Page): Promise<void> {
    if (what === 'water') { await this.whole(page); }
    const at = await page.evaluate(of => {
      const [{ box: [l, t, w, h], water, overhead }] = (self as unknown as { kyrieArenas: [Hall] }).kyrieArenas;
      const line = of === 'tree' ? overhead[0].beneath : water[0].at, by = Math.min(innerWidth / w, innerHeight / h);
      const [x, y] = [0, 1].map(i => line.reduce((n, p) => n + p[i]!, 0) / line.length) as [number, number];
      return [innerWidth / 2 + (x - l - w / 2) * by, innerHeight / 2 + (y - t - h / 2) * by] as const;
    }, what);
    await page.mouse.move(...at);
    for (let i = 0; i < 12; i++) { await page.mouse.wheel(0, -120); await page.waitForTimeout(60); }
    await page.waitForTimeout(1500);
  }
  // Each part as it is, and with everything it draws drawn so many times over.
  private static async parts(page: Page): Promise<Said[]> {
    // Drawn so many times over it is late, and effects would give way: turned off and on, they are all had again.
    for (let i = 0; i < 2; i++) { await page.keyboard.press('x'); await page.waitForTimeout(500); }
    await page.locator('.arena-costs tr[data-card]').first().waitFor({ timeout: 15_000 });
    const [few, lots] = this.over, once = await this.read(page, 1);
    const [less, often] = [await this.read(page, few), await this.read(page, lots)];
    await page.evaluate(this.many(1));
    if (often.some(s => s.gone)) { console.log('A part was done without: it is counted as less than it is.'); }
    return once.map((s, i) => ({ ...s, card: Math.max(0, (often[i]!.card - less[i]!.card) / (lots - few)) }));
  }
  private static async read(page: Page, times: number): Promise<Said[]> {
    await page.evaluate(this.many(times));
    // The clock begun afresh: what it has is the middle of the frames since.
    for (let i = 0; i < 2; i++) { await page.keyboard.press('f'); await page.waitForTimeout(100); }
    await page.waitForTimeout(1800);
    return page.locator('.arena-costs tr[data-card]').evaluateAll(rows => rows.map(row => ({
      is: row.children[0]!.textContent, thread: Number(row.children[1]!.textContent) || 0,
      gone: row.children[1]!.textContent === 'gone', card: Number((row as HTMLElement).dataset.card) })));
  }
  // In the page: whatever its card is asked to take or to draw, asked so many times over, and never let off for being
  // no nearer the eye than it was the time before.
  private static many(times: number): string {
    return `{ const gl = document.querySelector('.arena-frame canvas').getContext('webgl2');
      const { depthFunc } = WebGL2RenderingContext.prototype;
      gl.depthFunc = how => depthFunc.call(gl, how === gl.LESS ? gl.LEQUAL : how);
      for (const name of ['drawArrays', 'drawElements', 'texImage2D']) {
        const own = WebGL2RenderingContext.prototype[name];
        gl[name] = (...how) => { for (let i = 0; i < ${times}; i++) { own.apply(gl, how); } };
      } }`;
  }
}
await ArenaCosting.run();

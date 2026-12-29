/// <reference lib="dom" />
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Browser, Page } from 'playwright-core';
import { SiteBuild } from '../src/cli/site-build';
import { LensPages } from './support/lens-pages';
import { MonoBrowser } from './support/mono-browser';
import { Rail } from './support/rail';
import { RunnerSpeed } from './support/runner-speed';
import { SetOut } from './support/set-out';

// Every input answered at once (OR-91; the owner, 18 November: "we really should never have a user input that we don't
// respond to immediately somehow"), and nothing held (OR-185, 23 November: "No long presses"; a journey had been held
// to be set out on). In a1's first town, at a laptop's size with a mouse and a phone's with touch: an ordinary act (the
// way into the town), a talk opened and a reply in it, and a journey set out on from the map. Measured in the page:
// from the pointer's event (or the key's) to the row drawn taken (data-taken, while the engine answers) or the
// journey's On the way card, each under 100 ms. One gesture is one command (MT-24's receipts, read through the page's
// hook, kyrieMono.receipts; a journey's requests counted as sent to the engine, each leg its own receipt); a second
// press and a key while it is answered are no second command. CI's first run is its test: each size logs ANSWERED.
// taken: each row drawn taken, by its act; turned: the page turned to another mode (a talk opened).
// sentAt: each journey asked of the engine, by how long after the press.
interface Answers { taken: { act: string | null; ms: number }[]; turned: number[]; sentAt: number[] }
// A gesture's acknowledgement (ms) and settling, and where its settling went: the act, the engine's share, the page's.
interface Felt { ms?: number; settled: number; act?: string; engine?: number; drawn?: number; layers?: Layers }
// Where a way's settling went, layer by layer (OR-127), in ms: the press to its request sent (the page's handling of
// the hand); the request waiting for the worker's thread (what it was doing between frames); the host's wait for what
// it was taking up (waited), the act itself (act), its screen and its telling, and the host's own besides (host); the
// reply's passage back (back) and its reading (decode); the page from the answer to the frame drawn (drawn).
interface Layers { press: number; queued: number; waited: number; act: number; screen: number; narrative: number;
  host: number; back: number; decode: number }
class Answered {
  static readonly budget = 100;
  // An ordinary act settled, at p95 (BRIEF.md §4).
  static readonly settling = 300;
  // The ordinary acts read for the feel of play (OR-5001) after the first: how many, and of what rows (turned to where
  // the rows shown hold none: found).
  // A way back is the last of the four, under a row of its own (WayBack: place:came), where a room has no other.
  // Never one into the next hex, which opens the map and goes nowhere yet (OR-652): marked as the page is read (found).
  static readonly ways = { n: 10,
    of: ':is([data-act^="exit:"]:not([data-act-map]), [data-act="place:came"]):visible' };
  // Of a run of gestures: the acknowledgement (the row drawn taken, or what is under way said) and the settling, each
  // at its median and p95 (nearest below), over how many; and each act's own, with the engine's share of its settling
  // (from the page's perform to its answer, the worker's) and the page's (from the answer to the frame drawn).
  static felt(gestures: Felt[]) {
    const acks = gestures.map(g => g.ms ?? Infinity), settled = gestures.map(g => g.settled);
    return { acts: gestures.length, ack: { p50: this.at(acks, 0.5), p95: this.at(acks, 0.95) },
      settled: { p50: this.at(settled, 0.5), p95: this.at(settled, 0.95) },
      each: gestures.map(g => ({ act: g.act, ack: g.ms === undefined ? null : Math.round(g.ms), settled: g.settled,
        engine: g.engine, drawn: g.drawn, ...g.layers ? { layers: g.layers } : {} })) };
  }
  // The layers of a run of gestures, each at its median and p95, as felt reads the whole.
  static layered(gestures: Felt[]): Record<string, { p50: number; p95: number }> {
    const named = gestures.flatMap(g => g.layers ? [g.layers] : []);
    if (!named.length) { return {}; }
    return Object.fromEntries(Object.keys(named[0]!).map(k => {
      const xs = named.map(l => l[k as keyof Layers]);
      return [k, { p50: this.at(xs, 0.5), p95: this.at(xs, 0.95) }];
    }));
  }
  // The request a way sent (its first perform or travel since the press), read by layer from the worker's stamps.
  static async layers(page: Page): Promise<Layers | undefined> {
    return page.evaluate(() => {
      type Asked = { id: number; sent: number; arrived?: number; decoded?: number; at?: [number, number];
        timing?: Record<string, number> };
      const w = window as unknown as { __pressed: number; __asked: Asked[] };
      const a = w.__asked.find(r => r.sent >= w.__pressed && r.at), o = performance.timeOrigin;
      if (!a?.at || a.arrived === undefined || a.decoded === undefined) { return undefined; }
      const t = a.timing ?? {}, handled = a.at[1] - a.at[0];
      const [act, screen, narrative, waited] = [t.engine ?? 0, t.screen ?? 0, t.narrative ?? 0, t.waited ?? 0];
      const r = (x: number) => Math.round(x * 10) / 10;
      return { press: r(a.sent - w.__pressed), queued: r(a.at[0] - o - a.sent), waited, act, screen, narrative,
        host: r(handled - waited - act - screen - narrative), back: r(a.arrived - (a.at[1] - o)),
        decode: r(a.decoded - a.arrived) };
    });
  }
  // A way taken, read: its gesture's measure, and where its settling went (see felt).
  static async way(page: Page, touch: boolean): Promise<Felt> {
    const act = await page.locator(this.ways.of).first().getAttribute('data-act') ?? undefined;
    const g = await this.gesture(page, () => this.press(page, this.ways.of, touch, false)), t = await this.trace(page);
    const [perform, answered, drawn] = [t.perform[0], t.answered[0], t.drawn[0]], layers = await this.layers(page);
    return { ...g, act, ...layers ? { layers } : {},
      ...perform !== undefined && answered !== undefined ? { engine: answered - perform } : {},
      ...answered !== undefined && drawn !== undefined ? { drawn: drawn - answered } : {} };
  }
  // A way drawn among the rows shown, else turned to as a player turns to it (OR-5261): a busy place's four lead with
  // its people and its aim, its ways a lens away (the places lens: no More… at rest, doc/design/menu-items.md rule 4),
  // or on the pages a page turns where no lens is out (PlaceQuestion), each opening or turn taking no time, not itself
  // a way read. Whether one was found, within a round of the pages.
  static async found(page: Page): Promise<boolean> {
    for (let turn = 0; turn < 8; turn++) {
      await this.mapped(page);
      if (await page.locator(this.ways.of).count()) { return true; }
      // The ways the four have no room for are under a row of their own (More ways…: WaysRow), before the page after.
      const ways = page.locator('[data-act="place:kind:ways"]:visible');
      const more = await ways.count() ? ways : page.locator('[data-act="place:more"]:visible');
      if (!await more.count() && await page.locator('.rail-mark.opens-go').count()) {
        await Rail.open(page, 'go').catch(() => undefined);
        return this.lensed(page);
      }
      if (!await more.count()) { return false; }
      await more.first().click();
      await Answered.idle(page);
    }
    return !!await page.locator(this.ways.of).count();
  }
  // Through the places lens's own pages, a town's own ways first among them and its houses a page on (the Lucky Phoenix
  // of a landing whose four lead with the aim's way, its people and its notice).
  private static async lensed(page: Page): Promise<boolean> {
    for (let turn = 0; turn < 8; turn++) {
      await Answered.idle(page);
      await this.mapped(page);
      if (await page.locator(this.ways.of).count()) { return true; }
      const more = page.locator(LensPages.pager);
      if (!await more.count()) { return false; }
      await more.first().click();
    }
    return false;
  }
  // Each way drawn that is a journey over the country, marked so on the page: one the place's own choices do not hold
  // by a step (go), which are the map's.
  private static async mapped(page: Page): Promise<void> {
    await page.evaluate(() => {
      type Page = { kyrieMono: { inspect(): { choices: { id: string; command?: string }[] } } };
      const { choices } = (window as unknown as Page).kyrieMono.inspect();
      const steps = new Set(choices.filter(c => !/^(travel|view):/.test(c.command ?? '')).map(c => c.id));
      document.querySelectorAll('[data-act^="exit:"]').forEach(e => {
        e.toggleAttribute('data-act-map', !steps.has(e.getAttribute('data-act')!));
      });
    });
  }
  private static at(xs: number[], q: number): number {
    return Math.round([...xs].sort((a, b) => a - b)[Math.floor(q * (xs.length - 1))]! * 10) / 10;
  }
  // In the page from its first script: the first press since the last reset, and each row drawn taken since,
  // and each turn of the page's mode, by how long after it (a second press and a key meanwhile do not move it).
  static readonly script = () => {
    const w = window as unknown as { __pressed: number; __taken: { act: string | null; ms: number }[];
      __turned: number[]; __sent: string[]; __sentAt: number[] };
    w.__pressed = 0; w.__taken = []; w.__turned = []; w.__sent = []; w.__sentAt = [];
    addEventListener('pointerdown', () => { w.__pressed ||= performance.now(); }, true);
    addEventListener('keydown', e => { if ((e as KeyboardEvent).key === 'Enter') { w.__pressed ||= performance.now(); } },
      true);
    const seen = (e: Element) => {
      const after = performance.now() - w.__pressed;
      // A row drawn taken; or, a journey set out on from the map, its On the way card (WorldStage.Going); or what is
      // under way said at once where the menu it was chosen from is not drawn while it is (Told.Working: a way taken
      // into the country beyond, OR-5001).
      // Or a row that says to choose it again, the way being past what could end the company (OR-11787).
      if (e.hasAttribute('data-taken') || e.getAttribute('data-state') === 'travelling'
        || e.matches('.working, .grave-said')) {
        w.__taken.push({ act: e.getAttribute('data-act'), ms: after });
      }
    };
    new MutationObserver(ms => {
      for (const m of ms) {
        if (m.type === 'attributes' && m.attributeName === 'data-mode') { w.__turned.push(performance.now() - w.__pressed); }
        if (m.type === 'attributes') { seen(m.target as Element); continue; }
        for (const n of m.addedNodes) {
          if (n instanceof Element) {
            [n, ...n.querySelectorAll('[data-taken], [data-state="travelling"], .working, .grave-said')].forEach(seen);
          }
        }
      }
    }).observe(document, { attributes: true, attributeFilter: ['data-taken', 'data-mode', 'data-state'], childList: true,
      subtree: true });
    // What held the page's one thread (OR-91): each long task, by when and how long.
    (w as unknown as { __long: number[][] }).__long = [];
    new PerformanceObserver(l => (w as unknown as { __long: number[][] }).__long.push(...l.getEntries()
      .map(e => [Math.round(e.startTime), Math.round(e.duration)]))).observe({ type: 'longtask', buffered: true });
    // Each act asked of the engine, by its envelope's id: when it was sent, and its reply's arrival, reading and
    // stamps (the worker's own, on the shared clock, and the frame's timing), for its layers (OR-127).
    type Asked = { id: number; sent: number; arrived?: number; decoded?: number; at?: [number, number];
      timing?: Record<string, number> };
    const asked: Asked[] = (w as unknown as { __asked: Asked[] }).__asked = [];
    const Base = window.Worker, heard = (e: MessageEvent) => {
      const arrived = performance.now(), m = e.data as { kind: string; id: number; at?: [number, number];
        value?: { timing?: Record<string, number> } };
      const a = m?.kind === 'reply' ? asked.find(x => x.id === m.id) : undefined;
      if (a) { Object.assign(a, { arrived, decoded: performance.now(), at: m.at, timing: m.value?.timing }); }
    };
    const Heard = function (url: string | URL, options?: WorkerOptions) {
      const worker = new Base(url, options);
      worker.addEventListener('message', heard);
      return worker;
    } as unknown as typeof Worker;
    Heard.prototype = Base.prototype; window.Worker = Heard;
    const post = Worker.prototype.postMessage;
    Worker.prototype.postMessage = function (this: Worker, m: { id?: number; request?: { kind: string } },
      ...rest: never[]) {
      if (m?.request && ['perform', 'travel'].includes(m.request.kind)) {
        w.__sent.push(m.request.kind); asked.push({ id: m.id!, sent: performance.now() });
        if (asked.length > 200) { asked.shift(); }
      }
      if (m?.request?.kind === 'travel') { w.__sentAt.push(performance.now() - w.__pressed); }
      return post.call(this, m, ...rest);
    } as typeof post;
  };
  static reset(page: Page) {
    return page.evaluate(() => {
      const w = window as unknown as { __pressed: number; __taken: unknown[]; __turned: unknown[];
        __sentAt: unknown[] };
      w.__pressed = 0; w.__taken = []; w.__turned = []; w.__sentAt = [];
    });
  }
  static read(page: Page): Promise<Answers> {
    return page.evaluate(() => { const w = window as unknown as { __taken: Answers['taken'];
      __turned: number[]; __sentAt: number[] };
    return { taken: [...w.__taken], turned: [...w.__turned], sentAt: [...w.__sentAt] }; });
  }
  static sent(page: Page): Promise<number> {
    return page.evaluate(() => (window as unknown as { __sent: string[] }).__sent.length);
  }
  static receipts(page: Page): Promise<number> {
    return Answered.committed(page).then(r => r.length);
  }
  // Each receipt's act, by its declaration (Receipt.act, OR-7968): what was committed, not the command's spelling.
  static committed(page: Page): Promise<string[]> {
    return page.evaluate(async () => ((await (window as unknown as { kyrieMono: { receipts(): Promise<{ id: string;
      act?: { declaration: string } }[]> } }).kyrieMono.receipts()) ?? []).map(r => r.act?.declaration ?? r.id));
  }
  static idle(page: Page) {
    return page.waitForFunction(() => !(window as unknown as { kyrieMono: { inspect(): { pending: boolean } } })
      .kyrieMono.inspect().pending, null, { timeout: 60000 });
  }
  // A press as the hand makes it (a click, or a tap with touch), and a second press and Enter at once after it, while
  // the first is answered.
  static async press(page: Page, selector: string, touch: boolean, again = true) {
    const row = page.locator(selector).first();
    await row.scrollIntoViewIfNeeded();
    const b = (await row.boundingBox())!, x = b.x + b.width / 2, y = b.y + b.height / 2;
    if (touch) { await page.touchscreen.tap(x, y); } else { await page.mouse.click(x, y); }
    if (!again) { return; }
    if (touch) { await page.touchscreen.tap(x, y); } else { await page.mouse.click(x, y); }
    await page.keyboard.press('Enter');
  }
  // The page's thread from the journey's press (OR-91): when the act was performed, each drawing of the map and each
  // long task since, all from the press, in ms.
  static trace(page: Page) {
    return page.evaluate(() => {
      const from = (window as unknown as { __pressed: number }).__pressed, at = (t: number) => Math.round(t - from);
      const after = (e: PerformanceEntry) => e.startTime >= from;
      return { perform: performance.getEntriesByName('page:perform').filter(after).map(e => at(e.startTime)),
        draws: performance.getEntriesByName('board:draw').filter(after).slice(0, 40)
          .map(e => [at(e.startTime), Math.round(e.duration)]),
        drifts: performance.getEntriesByName('board:drift').filter(after).slice(0, 40).map(e => at(e.startTime)),
        // The drawings that cast the shadows again (the costliest), the board's knowledge laid, and the page's own
        // marks: the journey answered by the engine, and its walk on the map done.
        shaded: performance.getEntriesByName('board:shaded').filter(after).map(e => [at(e.startTime), Math.round(e.duration)]),
        know: performance.getEntriesByName('board:know').filter(after).map(e => [at(e.startTime), Math.round(e.duration)]),
        answered: performance.getEntriesByName('page:answered').filter(after).map(e => at(e.startTime)),
        walked: performance.getEntriesByName('page:walked').filter(after).map(e => at(e.startTime)),
        // The board at the journey's end: made again (board:made), or updated in place (board:update), its land
        // laid again a part a task (board:part) and shown (board:relaid), each [start, ms].
        ...Object.fromEntries(['board:made', 'board:update', 'board:part', 'board:relaid'].map(n => [n.slice(6),
          performance.getEntriesByName(n).filter(after).map(e => [at(e.startTime), Math.round(e.duration)])])),
        // The frame come set on the page, and drawn (React's commit of it).
        frame: performance.getEntriesByName('page:frame').filter(after).map(e => at(e.startTime)),
        drawn: performance.getEntriesByName('page:drawn').filter(after).map(e => at(e.startTime)),
        long: (window as unknown as { __long: number[][] }).__long.filter(([s]) => s! >= from)
          .map(([s, d]) => [at(s!), d]) };
    });
  }
  // A gesture's measure: the row drawn taken after it, the receipts it made, and the commands sent.
  static async gesture(page: Page, go: () => Promise<void>) {
    const [receipts, sent] = [await Answered.committed(page), await Answered.sent(page)];
    await Answered.reset(page);
    // Settled: from the press until the page is idle again, the answer drawn (measured from here, so a little over),
    // held to beta's 300 ms at its p95 over the feel.
    const began = performance.now();
    await go();
    await Answered.idle(page);
    const settled = Math.round(performance.now() - began), a = await Answered.read(page);
    // Answered: the row drawn taken, or the page turned to what it opened (a talk), whichever came first.
    const first = [a.taken[0]?.ms, a.turned[0]].filter((t): t is number => t !== undefined);
    return { ms: first.length ? Math.min(...first) : undefined, taken: a.taken[0]?.ms,
      sentAt: a.sentAt[0], settled,
      receipts: (await Answered.committed(page)).length - receipts.length,
      acts: (await Answered.committed(page)).slice(receipts.length),
      sent: await Answered.sent(page) - sent };
  }
}

// Played as the page is played, served over http (the site on Pages: OR-145, the lead's call of 24 November), the
// engine its own worker loading its own script. From file://, as the other browser specs open it, a worker may not be
// started from a file, so the engine's eighteen megabytes are read into the page as a script, and the page had paid
// for that text mid-play (a decoding of it and a major collection, 65-85 ms of the first act's drawing): that
// harness's act is measured too, once, and logged apart as such (ANSWERED-FILE), not as the page's.
describe.skipIf(!process.env.KYRIE_BROWSER)('every input answered at once', () => {
  let site = '', browser: Browser, server: ReturnType<typeof Bun.serve>;
  beforeAll(async () => {
    site = await mkdtemp(join(tmpdir(), 'kyrie-answered-'));
    await SiteBuild.site(site, {});
    server = Bun.serve({ port: 0, fetch: r => SiteBuild.serve(site, r) });
    browser = await MonoBrowser.launch();
  }, 300000);
  afterAll(async () => {
    await browser?.close(); await server?.stop(true); await rm(site, { recursive: true, force: true });
  });
  // Where the page is opened: served (as it is played), or from its file (the harness's way, measured apart).
  const opened = (file: boolean) => `${file ? `file://${site}/` : server.url}mono.html?world=a1&origin=lost&render=painted`;

  // Each size played once, its measures kept for both the ordinary case and the journey's timing.
  const played = new Map<string, Awaited<ReturnType<typeof play>>>();
  // A life begun in a1's first town, the page idle.
  async function begin(width: number, height: number, touch: boolean, file = false) {
    const context = await browser.newContext({ viewport: { width, height }, ...touch ? { hasTouch: true } : {} });
    await context.addInitScript(`(${Answered.script.toString()})()`);
    const page = await context.newPage(), errors: string[] = [];
    page.on('pageerror', e => errors.push(String(e)));
    await page.goto(opened(file));
    await page.waitForSelector('[data-mode="create"]', { timeout: 120000 });
    await SetOut.now(page);
    await page.waitForSelector('[data-mode="explore"]', { timeout: 120000 });
    await Answered.idle(page);
    return { context, page, errors };
  }
  async function play(width: number, height: number, touch: boolean) {
    const { context, page, errors } = await begin(width, height, touch);
    // An ordinary act: the way into the town.
    const pressed = await Answered.gesture(page, () => Answered.press(page, '[data-act^="exit:"]', touch));
    const layers = await Answered.layers(page), act = { ...pressed, ...layers ? { layers } : {} };
    // A talk opened, and a reply in it (not its leave-taking).
    const talk = await Answered.gesture(page, () => Answered.press(page, '[data-act$="#talk"]', touch));
    const reply = await Answered.gesture(page, () => Answered.press(page,
      '[data-mode="talk"] [data-act]:not([data-act$="#leave"]):not([data-act="talk:leave"]):not([data-act$="#talk"])', touch));
    await page.locator(':is([data-act$="#leave"], [data-act="talk:leave"], [data-control="page-away"])').first().click().catch(() => undefined);
    await Answered.idle(page);
    // A journey set out on from the map (none in a1's first town, whose four lead over the country to the map, OR-159):
    // the map opened, a place further off viewed, and its Travel to pressed once.
    const held = '[data-action="set-out"][data-act^="travel:"]';
    // The map is earned (OR-1245): the journey half stands on the earned stage, where M raises it.
    await Rail.earn(page); await Answered.idle(page);
    await page.keyboard.press('m');
    const far = page.locator('[data-action="map-view"][data-choice^="travel:"]:not(:has-text("Enter "))').first();
    if (await far.count()) {
      await far.click();
      await page.waitForSelector(held, { timeout: 8000 }).catch(() => undefined);
    }
    if (!await page.locator(held).count()) {
      const there = await page.evaluate(() => [...document.querySelectorAll('[data-act^="travel:"], [data-choice^="travel:"]')]
        .map(e => `${e.getAttribute('data-act') ?? e.getAttribute('data-choice')}`));
      throw new Error(`No Travel to at ${width}x${height}; travel rows here: ${there.join(', ') || 'none'}`);
    }
    const journey = await Answered.gesture(page, () => Answered.press(page, held, touch));
    console.log(`TRACE ${width}x${height} ${JSON.stringify(await Answered.trace(page))}`);
    console.log(`ANSWERED ${width}x${height} ${JSON.stringify({ act, talk, reply, journey })}`);
    await context.close();
    const felt = await feel(width, height, touch, act);
    return { act, talk, reply, journey, errors, felt };
  }
  // The feel of ordinary play (OR-5001), in a life of its own: ten more ways taken about the town after the first act,
  // each its acknowledgement and its settling read, for their median and p95 beside the single gestures'.
  async function feel(width: number, height: number, touch: boolean, first: Felt) {
    // The runner's own speed, read beside the walk before it and after (RunnerSpeed), and said with it.
    const runner = [await RunnerSpeed.read(browser)];
    const { context, page } = await begin(width, height, touch), feel = [first];
    for (let n = 0; n < Answered.ways.n && await Answered.found(page); n++) {
      feel.push(await Answered.way(page, touch));
    }
    runner.push(await RunnerSpeed.read(browser));
    const read = Answered.felt(feel), felt = { ...read, runner,
      steadied: RunnerSpeed.steadied(read.settled.p95, runner),
      ways: feel.slice(0, 3).map(g => RunnerSpeed.steadied(g.settled, runner)) };
    console.log(`FEEL ${width}x${height} ${JSON.stringify(felt)}`);
    const layered = Answered.layered(feel);
    console.log(`LAYERS ${width}x${height} ${JSON.stringify(layered)}`);
    await context.close();
    return { ...felt, layered };
  }
  async function measured(width: number, height: number, touch: boolean) {
    const key = `${width}x${height}`;
    if (!played.has(key)) { played.set(key, await play(width, height, touch)); }
    return played.get(key)!;
  }
  const sizes = [[1280, 800, false], [390, 844, true]] as const;
  // Its sizes written out, for the row it proves names each case (OR-13486; scripts/features/coverage).
  it.each([[1280, 800, false], [390, 844, true]] as const)(
    'at %ix%i: an act, a talk and its reply at once, and a journey at one press, once',
    async (width, height, touch) => {
      const { act, talk, reply, journey, errors, felt } = await measured(width, height, touch);
      // Each row drawn taken within the budget of its press; and over the ways taken after, at their p95.
      expect([act.ms, talk.ms, reply.ms].every(t => t !== undefined && t < Answered.budget)).toBe(true);
      expect(felt.ack.p95).toBeLessThan(Answered.budget);
      // And no way pressed waits for the worker's thread behind what it does between frames longer than that (OR-127:
      // a new life's world read into its packing at once had held the next way 70–110 ms; 12–26 ms at p95 since).
      expect(felt.layered.queued?.p95).toBeLessThan(Answered.budget);
      // The feel read over the first way and all ten after it, never fewer (OR-5261: two, its p95 a first way's).
      expect(felt.acts).toBe(Answered.ways.n + 1);
      // And an ordinary act settles within beta's budget at the feel's p95, the runner's own speed read out where it
      // is slower than CI's usual (OR-7614: 343 to 381 ms on runners where every act took half as long again).
      expect(felt.steadied).toBeLessThan(Answered.settling);
      // Each of a new life's first ways among them: the one the gestures' life began with, and the first two of the
      // feel's own (OR-5350: a town met for the first time, by an engine that has answered nothing yet).
      expect(felt.ways.map(ms => ms < Answered.settling)).toEqual([true, true, true]);
      // One gesture, one command: the second press and the key while it was answered made none.
      // A talk led for a word in it opens with that word said at the same press (OR-2324): the talk's act and the
      // word's, two receipts of one command (OR-8104); a talk led for nothing, its own alone.
      expect([act.receipts, reply.receipts]).toEqual([1, 1]);
      expect(talk.acts[0]).toBe('talk_to');
      expect(talk.acts.slice(1).every(a => a !== 'talk_to') && talk.acts.length <= 2).toBe(true);
      expect([act.sent, talk.sent, reply.sent]).toEqual([1, 1, 1]);
      // The journey pressed, pressed again and keyed while answered, commits once: one journey, its legs receipts.
      expect(journey.sent).toBe(1);
      expect(journey.receipts).toBeGreaterThanOrEqual(1);
      expect(errors).toEqual([]);
    }, 300000);
  // OR-91 (P0): the journey answered at once. Held, on 21 November, its card came 0.9-1.2 s after the press, then 522
  // and 531 ms with the map's drift paused (Board.busy), the hold's 520 ms of it; at one press (OR-185), the journey is
  // asked of the engine and its On the way card drawn within the budget of the press itself.
  it.each(sizes)('at %ix%i (touch: %p): a journey commits at its press, and is answered at once (OR-91)',
    async (width, height, touch) => {
      const { journey } = await measured(width, height, touch);
      expect(journey.sentAt !== undefined && journey.sentAt < Answered.budget).toBe(true);
      expect(journey.taken !== undefined && journey.taken < Answered.budget).toBe(true);
    }, 300000);
  // The harness's way in, once: the act from file://, answered within the budget as any, its settling logged apart.
  it('from its file at 1280x800: the act is answered at once, its settling logged as the harness\'s', async () => {
    const { context, page, errors } = await begin(1280, 800, false, true);
    const act = await Answered.gesture(page, () => Answered.press(page, '[data-act^="exit:"]', false));
    console.log(`ANSWERED-FILE 1280x800 ${JSON.stringify({ act })}`);
    await context.close();
    expect(act.ms !== undefined && act.ms < Answered.budget).toBe(true);
    expect(errors).toEqual([]);
  }, 300000);
});

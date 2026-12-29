/// <reference lib="dom" />
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Browser } from 'playwright-core';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';
import { RunnerSpeed } from './support/runner-speed';
import type { AheadIndex } from '../web/engine/first-kept';
import kept from './world-in-the-page.json';

// A new world in the page (OR-1138, OR-23): the built site served as Pages serves it, its worlds made ahead and the
// parses every world asks (scripts/site-snapshots.ts), Play pressed the moment the title shows and A new life, at once
// the moment it is asked. From Play to the first frame of play drawn with its acts, split where the engine answers
// the world, the life (creation) and the set-out (each reply's arrival in the page, read off the worker's messages),
// and the page's own drawing after it. And, apart from it, from Play to the first press answered: the first row of that
// frame that asks anything of the engine, pressed the moment the frame is drawn, until what came of it is drawn. Three
// cases: the world made ahead (the deployed default), whose first frame the site keeps and the page draws while its
// worker begins (KeptStart, OR-10400), the engine's own frame then held the same; the same world with no first frame
// kept (unkept: the way every other start takes, the engine waited for), on the same runner; and a world drawn in the
// page (the site's index naming no seed made ahead, so that the title rolls one and its country is drawn and set out on
// in the worker, as a life made in creation is: the parses every world asks taken from the site). Each run a fresh
// browser context. The medians are held by a ratchet (world-in-the-page.json, CI's apart from a machine's): a median
// may pass its baseline by half again, never more; a baseline is lowered by hand from a run's log when a number falls,
// never raised to pass. The headless measures they are read against are the quality gate's (scripts/quality:
// `ahead`, a world made ahead, 0.42 s on this machine; `start`, a world drawn, 4.2 s): the row's aim is within twice.
const seed = 'pufopude', runs = 4;
// catalog: the worker's first answer (its script begun); telling: the set-out's own time in the worker; acting: the
// first press's, there. Behind a frame kept no life is asked, and its creation is said as -1 (FirstKept.behind).
interface Run { total: number; answered: number; catalog: number; telling: number; acting: number; world: number;
  creation: number; setOut: number; page: number; title: number }
// begun: the engine's own phases of the first frame drawn (Frame.timing; none of a kept one).
interface Pressed { act?: string; first?: string; error: string; receipts: number; begun?: object }
interface Opened { words: number; row: number; on: number }
type Case = 'ahead' | 'unkept' | 'drawn';
interface Mono { kyrieMono: { inspect(): { pending: boolean; first?: string; error: string; begun?: object };
  receipts(): Promise<unknown[]> } }
class InThePage {
  static readonly slack = 0.5;
  // Beta's target for a life begun, in ms from Play (BRIEF §4), its runner's own speed read out where it is slower than
  // CI's usual: held for a world made ahead, to its first press answered. A world drawn is far from it (OR-10800); and
  // Safari's engine a little over it (OR-13485), held by its own baselines alone.
  static readonly begun = 1500;
  // Each message between the page and its worker, timed in the page (its kind, and for a reply, the request's).
  // A function expression, as the page is given it (a method's text is no expression).
  static readonly hook = function hook(): void {
    const log: { t: number; dir: 'out' | 'in'; id?: number; kind?: string; at?: [number, number] }[] = [];
    (window as unknown as { kyrieLog: typeof log }).kyrieLog = log;
    const post = Worker.prototype.postMessage;
    Worker.prototype.postMessage = function (this: Worker & { hooked?: boolean }, m: unknown, ...rest: unknown[]) {
      const e = m as { id?: number; request?: { kind?: string } };
      log.push({ t: performance.now(), dir: 'out', id: e?.id, kind: e?.request?.kind });
      if (!this.hooked) {
        this.hooked = true;
        this.addEventListener('message', (event: MessageEvent<{ kind?: string; id?: number; at?: [number, number] }>) =>
          log.push({ t: performance.now(), dir: 'in', id: event.data?.id, kind: event.data?.kind, at: event.data?.at }));
      }
      (post as (...a: unknown[]) => void).call(this, m, ...rest);
    } as typeof Worker.prototype.postMessage;
  };
  // The first row of the frame that asks something of the engine, pressed now, and when its answer is drawn. A function
  // expression, as the page is given it.
  static readonly press = async function press(): Promise<Pressed & { at: number }> {
    const mono = (window as unknown as Mono).kyrieMono, turn = () => new Promise(done => { setTimeout(done, 0); });
    const begun = mono.inspect().begun;
    let act: string | undefined;
    for (const row of document.querySelectorAll<HTMLElement>('.stage[data-mode="explore"] [data-act]')) {
      row.click(); await turn();
      if (mono.inspect().pending) { act = row.dataset.act; break; }
    }
    while (act && mono.inspect().pending) { await new Promise(requestAnimationFrame); }
    const at = performance.now(), receipts = await mono.receipts(), { first, error } = mono.inspect();
    return { at, act, first, error, receipts: receipts.length, ...begun ? { begun } : {} };
  };
  static async run(browser: Browser, port: number): Promise<{ run: Run; pressed: Pressed }> {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    await context.addInitScript(InThePage.hook);
    const page = await context.newPage(), began = Date.now();
    await page.goto(`http://localhost:${port}/mono.html?render=painted`);
    await page.waitForSelector('[data-action="begin"]', { state: 'visible', timeout: 60000 });
    const title = Date.now() - began;
    // The press made in the page as the frame is drawn, with no crossing to the driver between.
    await page.evaluate(`window.pressNow = ${InThePage.press.toString()}`);
    const timed = await page.evaluate(() => new Promise<{ start: number; end: number;
      pressed: Pressed & { at: number } }>(done => {
      const start = performance.now();
      let second = 0;
      const ready = () => document.querySelector('.stage[data-mode="explore"] [data-act], .prologue-page .go-on, '
        + '.prologue-page [data-action="answer"]');
      new MutationObserver((_, watching) => {
        const row = document.querySelector<HTMLElement>('.begin-menu [data-action="set-out-now"]');
        if (!second && row) { second = performance.now(); row.click(); return; }
        if (second && ready()) {
          const end = performance.now();
          watching.disconnect();
          void (window as unknown as { pressNow: typeof InThePage.press }).pressNow()
            .then(pressed => { done({ start, end, pressed }); });
        }
      }).observe(document.body, { subtree: true, childList: true, attributes: true });
      document.querySelector<HTMLElement>('[data-action="begin"]')!.click();
    }));
    const log = await page.evaluate(() => (window as unknown as { kyrieLog: { t: number; dir: string; id?: number;
      kind?: string; at?: [number, number] }[] }).kyrieLog);
    await context.close();
    // Each reply by the request it answers, the last asked of its kind after Play.
    const answer = (kind: string) => {
      const asked = log.filter(l => l.dir === 'out' && l.kind === kind).at(-1);
      return log.find(l => l.dir === 'in' && l.kind === 'reply' && l.id === asked?.id);
    };
    const replied = (kind: string) => Math.round((answer(kind)?.t ?? timed.start - 1) - timed.start);
    const inside = (kind: string) => { const [from, to] = answer(kind)?.at ?? [0, 0]; return Math.round(to - from); };
    const setOut = replied('set-out'), total = Math.round(timed.end - timed.start);
    return { pressed: timed.pressed, run: { title, total, answered: Math.round(timed.pressed.at - timed.start),
      catalog: replied('catalog'), telling: inside('set-out'), acting: inside('perform'),
      world: replied('world'), creation: replied('creation'), setOut, page: total - setOut } };
  }
  // As a player has it, the opening told apart (?opening): from Play to its first words drawn, to its way on standing
  // to be pressed, and, pressed again and again from then, to the next page drawn.
  static async opening(browser: Browser, port: number): Promise<Opened> {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();
    await page.goto(`http://localhost:${port}/mono.html?render=painted&opening`);
    await page.waitForSelector('[data-action="begin"]', { state: 'visible', timeout: 60000 });
    const opened = await page.evaluate(() => new Promise<Opened>(done => {
      const start = performance.now(), out = { words: 0, row: 0, on: 0 };
      const at = () => Math.round(performance.now() - start);
      const beat = () => document.querySelector<HTMLElement>('.prologue-page:not(.loading)')?.dataset.beat;
      const look = () => {
        document.querySelector<HTMLElement>('.begin-menu [data-action="set-out-now"]')?.click();
        const row = document.querySelector<HTMLButtonElement>('.prologue-page:not(.loading) .go-on:not([disabled])');
        if (!out.words && document.querySelector('.prologue-page .beat')) { out.words = at(); }
        if (!out.row && row) { out.row = at(); }
        if (out.row && beat() !== '0') { out.on = at(); done(out); return; }
        row?.click(); requestAnimationFrame(look);
      };
      document.querySelector<HTMLElement>('[data-action="begin"]')!.click(); requestAnimationFrame(look);
    }));
    await context.close();
    return opened;
  }
  static median(xs: number[]): number { const s = [...xs].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]!; }
  static said(rs: Run[]) {
    const keys = ['total', 'answered', 'catalog', 'telling', 'acting', 'world', 'creation', 'setOut', 'page', 'title'] as const;
    return Object.fromEntries(keys.map(k => [k, InThePage.median(rs.map(r => r[k]))])) as Record<keyof Run, number>;
  }
  // Safari's engine has its own numbers, on CI alone (OR-13485): the same site, opened as its players open it.
  static readonly safari = process.env.KYRIE_ENGINE === 'webkit';
  static baseline(how: Case | 'answered'): number {
    const by = (!process.env.CI ? this.safari ? {} : kept.local : this.safari ? kept.webkit : kept.ci) as Record<string,
      number | null>;
    return by[how] ?? Infinity;
  }
  // The line a log is read by: Chrome's is the exit's (scripts/health/last-night.ts), Safari's says that it is.
  static readonly line = `IN THE PAGE${this.safari ? ' OF WEBKIT' : ''}`;
}

describe.skipIf(!process.env.KYRIE_BROWSER)('A new world in the page', () => {
  let site = '', browser: Browser;
  const servers = {} as Record<Case, ReturnType<typeof Bun.serve>>;
  // How often each site was asked for the authored files' texts (AuthoredTexts, OR-13481).
  const texts: Record<Case, number> = { ahead: 0, unkept: 0, drawn: 0 };
  beforeAll(async () => {
    site = await mkdtemp(join(tmpdir(), 'kyrie-in-the-page-'));
    await SiteBuild.site(site);
    const made = Bun.spawnSync(['bun', 'scripts/site-snapshots.ts', join(site, 'snapshots'), '--seeds', seed],
      { cwd: SiteBuild.root, stderr: 'inherit' });
    expect(made.exitCode).toBe(0);
    const index = JSON.parse(await readFile(join(site, 'snapshots/index.json'), 'utf8')) as AheadIndex;
    expect(index.parses).toBeString();
    expect(index.seeds[seed]?.first).toBeDefined();
    // The site as built; the same with no first frame kept; and with no seed made ahead (a world drawn, its parses
    // taken).
    const without = { ...index, seeds: { [seed]: { ...index.seeds[seed]!, first: undefined } } };
    const serving = (how: Case, named: AheadIndex) => Bun.serve({ port: 0, fetch: async (request: Request) => {
      const { pathname } = new URL(request.url);
      if (/\/texts-\w+\.js$/.test(pathname)) { texts[how]++; }
      return pathname.endsWith('/snapshots/index.json') ? Response.json(named) : SiteBuild.serve(site, request);
    } });
    servers.ahead = serving('ahead', index); servers.unkept = serving('unkept', without);
    servers.drawn = serving('drawn', { ...index, seeds: {} });
    browser = await MonoBrowser.launch();
  }, 600000);
  afterAll(async () => {
    await browser?.close(); for (const s of Object.values(servers)) { await s.stop(true); }
    await rm(site, { recursive: true, force: true });
  });
  it.each([["ahead"], ["unkept"], ["drawn"]] as const)('%s', async how => {
    // The runner's own speed, read before the runs and after (RunnerSpeed), and said with them.
    const rs: Run[] = [], pressed: Pressed[] = [], runner = [await RunnerSpeed.read(browser)];
    for (let i = 0; i < runs; i++) {
      const r = await InThePage.run(browser, servers[how].port!);
      rs.push(r.run); pressed.push(r.pressed);
    }
    runner.push(await RunnerSpeed.read(browser));
    const said = InThePage.said(rs), baseline = InThePage.baseline(how);
    console.log(`${InThePage.line} ${how} ${JSON.stringify(said)} totals=${JSON.stringify(rs.map(r => r.total))} `
      + `baseline=${baseline} runner=${JSON.stringify(runner)} pressed=${JSON.stringify(pressed[0])}`);
    // Every press answered by the engine; and the kept frame the one the engine then told.
    for (const p of pressed) {
      expect(p).toMatchObject({ act: expect.any(String), error: '' });
      expect(p.receipts).toBeGreaterThan(0);
      expect(p.first).toBe(how === 'ahead' ? 'same' : undefined);
    }
    expect(rs.every(r => r.setOut > 0)).toBe(true);
    // The first press on a world made ahead answered, and the texts no part of what was waited for; a world drawn is
    // drawn from them, fetched once a page.
    expect(texts[how]).toBe(how === 'drawn' ? runs : 0);
    // As on a usual runner (RunnerSpeed): one half as slow again had read 2,154 ms, red, where it was 1,485.
    expect(RunnerSpeed.steadied(said.total, runner)).toBeLessThanOrEqual(baseline * (1 + InThePage.slack));
    // The first press on the kept frame, held apart: a frame drawn sooner is never read as a press answered sooner.
    if (how === 'ahead') {
      expect(RunnerSpeed.steadied(said.answered, runner))
        .toBeLessThanOrEqual(InThePage.baseline('answered') * (1 + InThePage.slack));
      if (!InThePage.safari) { expect(RunnerSpeed.steadied(said.answered, runner)).toBeLessThan(InThePage.begun); }
    }
  }, 900000);
  it.each(['ahead', 'unkept'] as const)('the opening, as a player has it: %s', async how => {
    const rs: Opened[] = [];
    for (let i = 0; i < runs; i++) { rs.push(await InThePage.opening(browser, servers[how].port!)); }
    const said = Object.fromEntries((['words', 'row', 'on'] as const).map(k => [k, InThePage.median(rs.map(r => r[k]))]));
    console.log(`${InThePage.line} opening ${how} ${JSON.stringify(said)} runs=${JSON.stringify(rs)}`);
    expect(rs.every(r => r.on > 0)).toBe(true);
  }, 300000);
});

/// <reference lib="dom" />
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Browser } from 'playwright-core';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';
import kept from './world-in-the-page.json';

// A new world in the page (OR-1138, OR-23): the built site served as Pages serves it, its worlds made ahead and the
// parses every world asks (scripts/site-snapshots.ts), Play pressed the moment the title shows and A new life, at once
// the moment it is asked. From Play to the first frame of play drawn with its acts, split where the engine answers
// the world, the life (creation) and the set-out (each reply's arrival in the page, read off the worker's messages),
// and the page's own drawing after it. Two cases: the world made ahead (the deployed default), and a world drawn in the
// page (the site's index naming no seed made ahead, so that the title rolls one and its country is drawn and set out on
// in the worker, as a life made in creation is: the parses every world asks taken from the site). Each run a fresh
// browser context. The medians are held by a ratchet (world-in-the-page.json, CI's apart from a machine's): a median
// may pass its baseline by half again, never more; a baseline is lowered by hand from a run's log when a number falls,
// never raised to pass. The headless measures they are read against are the quality gate's (scripts/quality:
// `ahead`, a world made ahead, 0.42 s on this machine; `start`, a world drawn, 4.2 s): the row's aim is within twice.
const seed = 'pufopude', runs = 4;
interface Run { total: number; world: number; creation: number; setOut: number; page: number; title: number }
type Case = 'ahead' | 'drawn';
class InThePage {
  static readonly slack = 0.5;
  // Each message between the page and its worker, timed in the page (its kind, and for a reply, the request's).
  // A function expression, as the page is given it (a method's text is no expression).
  static readonly hook = function hook(): void {
    const log: { t: number; dir: 'out' | 'in'; id?: number; kind?: string }[] = [];
    (window as unknown as { kyrieLog: typeof log }).kyrieLog = log;
    const post = Worker.prototype.postMessage;
    Worker.prototype.postMessage = function (this: Worker & { hooked?: boolean }, m: unknown, ...rest: unknown[]) {
      const e = m as { id?: number; request?: { kind?: string } };
      log.push({ t: performance.now(), dir: 'out', id: e?.id, kind: e?.request?.kind });
      if (!this.hooked) {
        this.hooked = true;
        this.addEventListener('message', (event: MessageEvent<{ kind?: string; id?: number }>) =>
          log.push({ t: performance.now(), dir: 'in', id: event.data?.id, kind: event.data?.kind }));
      }
      (post as (...a: unknown[]) => void).call(this, m, ...rest);
    } as typeof Worker.prototype.postMessage;
  };
  static async run(browser: Browser, port: number): Promise<Run> {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    await context.addInitScript(InThePage.hook);
    const page = await context.newPage(), began = Date.now();
    await page.goto(`http://localhost:${port}/mono.html?render=painted`);
    await page.waitForSelector('[data-action="begin"]', { state: 'visible', timeout: 60000 });
    const title = Date.now() - began;
    const timed = await page.evaluate(() => new Promise<{ start: number; end: number }>(done => {
      const start = performance.now();
      let second = 0;
      const ready = () => document.querySelector('.stage[data-mode="explore"] [data-act], .prologue-page .go-on, '
        + '.prologue-page [data-action="answer"]');
      new MutationObserver((_, watching) => {
        const row = document.querySelector<HTMLElement>('.begin-menu [data-action="set-out-now"]');
        if (!second && row) { second = performance.now(); row.click(); return; }
        if (second && ready()) { watching.disconnect(); done({ start, end: performance.now() }); }
      }).observe(document.body, { subtree: true, childList: true, attributes: true });
      document.querySelector<HTMLElement>('[data-action="begin"]')!.click();
    }));
    const log = await page.evaluate(() => (window as unknown as { kyrieLog: { t: number; dir: string; id?: number;
      kind?: string }[] }).kyrieLog);
    await context.close();
    // Each reply by the request it answers, the last asked of its kind after Play.
    const replied = (kind: string) => {
      const asked = log.filter(l => l.dir === 'out' && l.kind === kind).at(-1);
      const reply = log.find(l => l.dir === 'in' && l.kind === 'reply' && l.id === asked?.id);
      return reply ? Math.round(reply.t - timed.start) : -1;
    };
    const setOut = replied('set-out');
    return { title, total: Math.round(timed.end - timed.start), world: replied('world'), creation: replied('creation'),
      setOut, page: Math.round(timed.end - timed.start) - setOut };
  }
  static median(xs: number[]): number { const s = [...xs].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]!; }
  static said(rs: Run[]) {
    const keys = ['total', 'world', 'creation', 'setOut', 'page', 'title'] as const;
    return Object.fromEntries(keys.map(k => [k, InThePage.median(rs.map(r => r[k]))])) as Record<keyof Run, number>;
  }
  static baseline(how: Case): number {
    const by = (process.env.CI ? kept.ci : kept.local) as Record<string, number | null>;
    return by[how] ?? Infinity;
  }
}

describe.skipIf(!process.env.KYRIE_BROWSER)('A new world in the page', () => {
  let site = '', fetched = 0, browser: Browser, server: ReturnType<typeof Bun.serve>, drawn: ReturnType<typeof Bun.serve>;
  beforeAll(async () => {
    site = await mkdtemp(join(tmpdir(), 'kyrie-in-the-page-'));
    await SiteBuild.site(site);
    const made = Bun.spawnSync(['bun', 'scripts/site-snapshots.ts', join(site, 'snapshots'), '--seeds', seed],
      { cwd: SiteBuild.root, stderr: 'inherit' });
    expect(made.exitCode).toBe(0);
    const index = JSON.parse(await readFile(join(site, 'snapshots/index.json'), 'utf8')) as { parses?: string };
    expect(index.parses).toBeString();
    const serve = (request: Request) => {
      if (new URL(request.url).pathname.endsWith('/snapshots/' + index.parses + '.json')) { fetched++; }
      return SiteBuild.serve(site, request);
    };
    // Two servers: the site as built, and the same with no seed made ahead (a world drawn, its parses taken).
    server = Bun.serve({ port: 0, fetch: serve });
    drawn = Bun.serve({ port: 0, fetch: async (request: Request) => {
      if (new URL(request.url).pathname.endsWith('/snapshots/index.json')) { return Response.json({ ...index, seeds: {} }); }
      return serve(request);
    } });
    browser = await MonoBrowser.launch();
  }, 600000);
  afterAll(async () => {
    await browser?.close(); await server?.stop(true); await drawn?.stop(true);
    await rm(site, { recursive: true, force: true });
  });
  it.each(['ahead', 'drawn'] as const)('%s', async how => {
    const rs: Run[] = [], counts: number[] = [];
    for (let i = 0; i < runs; i++) {
      fetched = 0;
      rs.push(await InThePage.run(browser, (how === 'drawn' ? drawn : server).port!));
      counts.push(fetched);
    }
    const said = InThePage.said(rs), baseline = InThePage.baseline(how);
    console.log(`IN THE PAGE ${how} ${JSON.stringify(said)} totals=${JSON.stringify(rs.map(r => r.total))} `
      + `baseline=${baseline}`);
    expect(counts).toEqual(Array(runs).fill(how === 'drawn' ? 1 : 0));
    expect(rs.every(r => r.setOut > 0)).toBe(true);
    expect(said.total).toBeLessThanOrEqual(baseline * (1 + InThePage.slack));
  }, 900000);
});

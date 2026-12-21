/// <reference lib="dom" />
// The same sustained journey in a real browser: the commands a profile recorded (scripts/journey-profile.ts --out),
// done in the built page by their ids (kyrieMono.act), in a tablet's viewport with the page's processor slowed if
// asked (CDP Emulation.setCPUThrottlingRate, which slows the page's thread and not its engine's worker). Each command
// is timed as the page times a choice (web/reader/timings.ts: from the choice to the second frame painted after the
// answer, with the engine's own share and the render), and the page's heap after a collection and what it keeps in
// the browser are recorded as it goes. Fights go on by the game's own tactics, as the page's T does.
//   bun run web:build
//   LD_LIBRARY_PATH=… bun scripts/journey-browser.ts <steps.jsonl> <seed> [--class warrior] [--origin wanderer]
//     [--throttle 1] [--width 820] [--height 1180] [--out file.jsonl] [--every 25] [--think ms]
//     [--worker-profile file.cpuprofile]
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium, type CDPSession, type Page } from 'playwright-core';
import { JourneyProfile, type JourneyStep } from './journey-profile';
import { JourneyReport } from './journey-report';

interface Mono {
  inspect(): { mode: string; pending: boolean; combat?: { ours: boolean; outcome: string | null };
    timings: { total: number; engine?: number; screen?: number; narrative?: number; render: number;
      crossing?: { to: number; worker: number; back: number } }[];
    keeps: { ms: number; size: number }[] };
  begin(r: unknown): Promise<void>; act(command: string, said: string): void; auto(): void; back(): void;
}
interface BrowserStep {
  step: number; choice: string; total: number; engine: number; screen: number; narrative: number; render: number;
  fight: number; heap: number; kept: number;
  // The act's request crossing to the worker, its time there, and its answer crossing back (Timings.crossed).
  to: number; worker: number; back: number;
  // The page's keeping of the game after the command before this one (see Timings.kept).
  keep: number;
}
export class JourneyBrowser {
  constructor(private readonly page: Page, private readonly cdp: CDPSession) {}
  static async main(args: string[]): Promise<number> {
    const [file, seed] = args;
    if (!file || !seed) { console.error('usage: bun scripts/journey-browser.ts <steps.jsonl> <seed> [options]'); return 1; }
    const option = JourneyProfile.option.bind(JourneyProfile, args);
    const steps = readFileSync(file, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l) as JourneyStep);
    const chromiumAt = process.env.KYRIE_CHROMIUM;
    const browser = await chromium.launch(chromiumAt ? { executablePath: chromiumAt } : {});
    try {
      const page = await browser.newPage({ viewport: { width: Number(option('width', '820')),
        height: Number(option('height', '1180')) }, hasTouch: true });
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: Number(option('throttle', '1')) });
      const profile = option('worker-profile', '');
      if (profile) { await JourneyBrowser.workerProfiler(cdp); }
      const journey = new JourneyBrowser(page, cdp), every = Number(option('every', '25'));
      await page.goto(`file://${resolve(import.meta.dir, '../out/site/mono.html')}?render=painted`);
      await page.evaluate(() => { try { localStorage.clear(); } catch { /* file:// may refuse storage */ } });
      await page.reload();
      await page.waitForFunction(() => 'kyrieMono' in window);
      // As a player reads the title first: its country drawn and the start Set out now asks made ready, the engine
      // idle (kyrieMono.idle), so that what the title readied is not still being made under the first acts.
      await page.evaluate('window.kyrieMono.idle()');
      const began = performance.now();
      await journey.begin({ campaign: 'world', seed, party: [{ name: 'Wenna', raceId: 'human',
        classId: option('class', 'warrior') }], origin: option('origin', 'wanderer') });
      console.log(`begin ${Math.round(performance.now() - began)} ms`);
      if (profile) { await JourneyBrowser.toWorker('Profiler.start', {}); }
      const done = await journey.play(steps, every, Number(option('think', '0'))), out = option('out', '');
      if (profile) {
        const stopped = await JourneyBrowser.toWorker('Profiler.stop', {}) as { profile: unknown };
        writeFileSync(profile, JSON.stringify(stopped.profile));
      }
      JourneyBrowser.summary(done);
      if (out) { writeFileSync(out, done.map(s => JSON.stringify(s)).join('\n') + '\n'); }
      return done.length === steps.length ? 0 : 1;
    } finally { await browser.close(); }
  }
  // The engine's worker profiled (--worker-profile file.cpuprofile): Playwright opens no session on a worker, so the
  // page's own attaches to it (Target.setAutoAttach) and the Profiler is driven by messages to its target; the busy
  // runs between acts are what the worker did meanwhile (13 December: a start made ready for the title's seed, a
  // second of it, behind the second act).
  private static cdp?: CDPSession; private static worker?: string; private static asked = 0;
  private static readonly answers = new Map<number, (v: unknown) => void>();
  static async workerProfiler(cdp: CDPSession) {
    JourneyBrowser.cdp = cdp;
    cdp.on('Target.attachedToTarget', (e: { sessionId: string; targetInfo: { type: string; url: string } }) => {
      if (e.targetInfo.type === 'worker' && !JourneyBrowser.worker) {
        JourneyBrowser.worker = e.sessionId;
        void JourneyBrowser.toWorker('Profiler.enable', {})
          .then(() => JourneyBrowser.toWorker('Profiler.setSamplingInterval', { interval: 200 }));
      }
    });
    cdp.on('Target.receivedMessageFromTarget', (e: { sessionId: string; message: string }) => {
      const m = JSON.parse(e.message) as { id?: number; result?: unknown };
      if (m.id !== undefined) { JourneyBrowser.answers.get(m.id)?.(m.result); JourneyBrowser.answers.delete(m.id); }
    });
    await cdp.send('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: false, flatten: false });
  }
  static toWorker(method: string, params: object): Promise<unknown> {
    const id = ++JourneyBrowser.asked;
    return new Promise(resolve => {
      JourneyBrowser.answers.set(id, resolve);
      void JourneyBrowser.cdp!.send('Target.sendMessageToTarget', { sessionId: JourneyBrowser.worker!,
        message: JSON.stringify({ id, method, params }) });
    });
  }
  private mono<T>(body: (m: Mono) => T): Promise<T> {
    return this.page.evaluate(`(${body.toString()})(window.kyrieMono)`) as Promise<T>;
  }
  private async settled() {
    await this.page.waitForFunction('!window.kyrieMono.inspect().pending && window.kyrieMono.inspect().mode !== "create"',
      null, { timeout: 600000, polling: 20 });
  }
  async begin(request: unknown) {
    await this.page.evaluate(`window.kyrieMono.begin(${JSON.stringify(request)})`);
    await this.page.waitForFunction('window.kyrieMono.inspect().mode === "explore"', null, { timeout: 600000 });
  }
  // think: a pause before each choice, as a player takes, in which the page and its engine do what follows a command.
  async play(steps: JourneyStep[], every: number, think = 0): Promise<BrowserStep[]> {
    const done: BrowserStep[] = [];
    for (const s of steps) {
      // The page keeps its last 200 timings: a new one is told by the last one changing, not by their count.
      const before = await this.page.evaluate('JSON.stringify(window.kyrieMono.inspect().timings.at(-1) ?? null)');
      const keep = await this.page.evaluate('window.kyrieMono.inspect().keeps.at(-1)?.ms ?? 0') as number;
      await this.page.evaluate(`window.kyrieMono.act(${JSON.stringify(s.command)}, ${JSON.stringify(s.choice)})`);
      await this.settled();
      const fight = await this.fight();
      const timing = await this.page.waitForFunction(`JSON.stringify(window.kyrieMono.inspect().timings.at(-1) ?? null)
        !== ${JSON.stringify(before)} && window.kyrieMono.inspect().timings.at(-1)`, null, { timeout: 60000 })
        .then(h => h.jsonValue()) as Mono['inspect'] extends () => { timings: (infer T)[] } ? T : never;
      done.push({ step: s.step, choice: s.choice, total: timing.total, engine: timing.engine ?? 0,
        screen: timing.screen ?? 0, narrative: timing.narrative ?? 0, render: timing.render, fight, keep,
        to: timing.crossing?.to ?? 0, worker: timing.crossing?.worker ?? 0, back: timing.crossing?.back ?? 0,
        ...await this.size(s.step % every === 0) });
      if (s.step % every === 0) { JourneyBrowser.row(done.slice(-every)); }
      if (think) { await this.page.waitForTimeout(think); }
    }
    return done;
  }
  // A fight the command began, fought out by the game's own tactics and left: how long it took, all told.
  private async fight(): Promise<number> {
    const started = performance.now();
    for (let i = 0; i < 400 && (await this.mono(m => m.inspect().mode)) === 'combat'; i++) {
      const outcome = await this.mono(m => m.inspect().combat?.outcome ?? null);
      await this.page.evaluate(outcome ? 'window.kyrieMono.back()' : 'window.kyrieMono.auto()');
      await this.settled();
    }
    return Math.round(performance.now() - started);
  }
  // The page's heap (after a collection, at the end of each window) and what it keeps in this browser.
  private async size(collect: boolean): Promise<{ heap: number; kept: number }> {
    if (collect) { await this.cdp.send('HeapProfiler.collectGarbage'); }
    const heap = await this.cdp.send('Runtime.getHeapUsage');
    const kept = await this.page.evaluate(() => {
      try { return Object.keys(localStorage).reduce((n, k) => n + (localStorage.getItem(k)?.length ?? 0), 0); }
      catch { return 0; }
    });
    return { heap: Math.round(heap.usedSize / 1e6), kept };
  }
  private static median(w: BrowserStep[], k: keyof BrowserStep): number {
    return JourneyReport.pct(w.map(s => s[k] as number), 0.5);
  }
  private static row(w: BrowserStep[]) {
    const last = w.at(-1)!;
    console.log(`steps ${w[0]!.step}-${last.step}: choice to paint p50 ${this.median(w, 'total')} max`
      + ` ${Math.max(...w.map(s => s.total))} | engine ${this.median(w, 'engine')} screen ${this.median(w, 'screen')}`
      + ` render ${this.median(w, 'render')} keep ${this.median(w, 'keep')} | page heap ${last.heap}MB`
      + ` kept ${Math.round(last.kept / 1000)}k`);
  }
  private static summary(done: BrowserStep[]) {
    for (const k of ['total', 'to', 'worker', 'engine', 'screen', 'narrative', 'back', 'render', 'fight', 'keep'] as const) {
      const all = done.map(s => s[k]);
      console.log(`${k}: p50 ${JourneyReport.pct(all, 0.5)} p90 ${JourneyReport.pct(all, 0.9)}`
        + ` p99 ${JourneyReport.pct(all, 0.99)} max ${Math.max(...all)} ms`);
    }
  }
}
if (import.meta.main) { process.exitCode = await JourneyBrowser.main(process.argv.slice(2)); }

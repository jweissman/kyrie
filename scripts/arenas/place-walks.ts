import '../../src/boot/preload';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { chromium, type Browser, type Page } from 'playwright-core';
import { SiteBuild } from '../../src/cli/site-build';
import type { Cost } from '../../web/arenas/arena-painter';
import { ArenasKept } from './kept';
import type { Walked } from './place-walks-page';

type Point = readonly [number, number];
// What a place is: how many squares there are to walk on; what was fetched until it stood and by the end of the walk,
// its own and what every place has, in bytes; when it stood, in milliseconds; and every frame, stop by stop.
interface Place { kind: string; squares: number; stood: number; fetched: Fetched; more: Fetched; stops: Stop[] }
interface Stop { at: Point; frames: Walked[]; costs?: readonly Cost[] }
interface Fetched { own: number; all: number }
interface Asked { kyriePlaceWalks: { path(many: number): { squares: number; stops: Point[] }; stands(at: Point): void;
  goes(to: Point): void; says(): Walked[]; parts(): void; costs: readonly Cost[]; there: string } }

// Each walked place by a fixed path, and what it costs (DR-753, OR-14424): what it weighs, when it stands, what is
// drawn and is alive in sight, and how long the page and the card are at a frame of it.
//   bun scripts/arenas/place-walks.ts makes <folder> [place …]              a site with those places alone
//   scripts/machine/alone.sh bun scripts/arenas/place-walks.ts <place …>    under a minute for each
// --site=<that folder>, or it is made each time; --stops=8, or --at=<x,y/x,y> for those alone; --size=1622x1138;
// --dots=<how many points of the screen to one of the page's>; --json=<file>; --each: every stop too; --parts: what
// each part of the picture costs there, in place of the card's whole time.
class PlaceWalks {
  // How long is waited at a stop, for what comes into sight there to come in; and how long is walked from it.
  private static readonly is = { waits: 900, walks: 2000 } as const;
  private static told(name: string): string | undefined {
    return process.argv.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3);
  }
  static async start(): Promise<void> {
    const all = process.argv.slice(2).filter(a => !a.startsWith('--'));
    if (all[0] === 'makes') { await this.makes(resolve(all[1]!), all.slice(2)); return; }
    if (!all.length) { throw new Error('makes, or the places that are to be walked'); }
    const own = this.told('site'), site = resolve(own ?? await mkdtemp(join(tmpdir(), 'kyrie-places-')));
    try {
      if (!own) { await this.makes(site, all); }
      const places = await this.browses(site, all), json = this.told('json');
      console.table(Object.fromEntries(places.map(p => [p.kind, this.row(p)])));
      for (const { stops } of places) { for (const stop of stops) { this.parts(stop); } }
      if (process.argv.includes('--each')) { for (const p of places) { this.stops(p); } }
      if (json) { await Bun.write(json, JSON.stringify(places)); }
    } finally { if (!own) { await rm(site, { recursive: true, force: true }); } }
  }
  private static async makes(site: string, kinds: readonly string[]): Promise<void> {
    await SiteBuild.arenas(site);
    await SiteBuild.hall(site);
    await ArenasKept.put(site, kinds.length ? kinds.map(kind => ({ kind, key: 'one' })) : undefined);
  }
  private static async browses(site: string, kinds: readonly string[]): Promise<Place[]> {
    const serve = Bun.serve({ port: 0, fetch: SiteBuild.serve.bind(SiteBuild, site) }), out: Place[] = [];
    const path = process.env.KYRIE_CHROMIUM, browser = await chromium.launch({ ...path && { executablePath: path },
      args: ['--enable-gpu', '--use-angle=gl', '--ignore-gpu-blocklist'] });
    const script = await Bun.build({ entrypoints: [join(import.meta.dir, 'place-walks-page.ts')], target: 'browser',
      format: 'iife' });
    const content = await script.outputs[0]!.text();
    try {
      for (const kind of kinds) { out.push(await this.walked(browser, { kind, at: serve.url.origin, content })); }
    } finally { await browser.close(); await serve.stop(true); }
    return out;
  }
  private static async walked(browser: Browser, { kind, at, content }: Record<'kind' | 'at' | 'content', string>):
  Promise<Place> {
    const [width, height] = (this.told('size') ?? '1622x1138').split('x').map(Number) as [number, number];
    const context = await browser.newContext({ viewport: { width, height },
      deviceScaleFactor: Number(this.told('dots') ?? 1) }), page = await context.newPage();
    page.on('pageerror', e => { console.error(e.stack); });
    await page.addInitScript({ content });
    const came = await this.weighed(page), began = performance.now();
    await page.goto(`${at}/arenas/index.html#${kind}`);
    await page.waitForFunction(k => (window as unknown as Asked).kyriePlaceWalks.there === k, kind, { timeout: 60000 });
    const stood = performance.now() - began, fetched = this.weight(came, kind);
    // What nobody waits for is made after that, a little in each frame.
    await page.waitForTimeout(6000);
    const path = await page.evaluate(n => (window as unknown as Asked).kyriePlaceWalks.path(n),
      Number(this.told('stops') ?? 8));
    const { squares } = path, own = this.told('at')?.split('/').map(at => at.split(',').map(Number) as [number, number]);
    const stops = own ?? path.stops, parts = process.argv.includes('--parts');
    if (parts) { await page.evaluate(() => { (window as unknown as Asked).kyriePlaceWalks.parts(); }); }
    const walked: Stop[] = [];
    for (const [i, from] of stops.entries()) {
      const frames = await this.stop(page, from, stops[(i + 1) % stops.length]!);
      const costs = parts ? await page.evaluate(() => (window as unknown as Asked).kyriePlaceWalks.costs) : undefined;
      walked.push({ at: from, frames, ...costs && { costs } });
    }
    const more = this.weight(came, kind);
    await context.close();
    return { kind, squares, stood, fetched, more, stops: walked };
  }
  private static async stop(page: Page, from: Point, to: Point): Promise<Walked[]> {
    await page.evaluate(p => { (window as unknown as Asked).kyriePlaceWalks.stands(p); }, from);
    await page.waitForTimeout(this.is.waits);
    await page.evaluate(p => {
      const { kyriePlaceWalks: walks } = window as unknown as Asked;
      walks.says();
      walks.goes(p);
    }, to);
    await page.waitForTimeout(this.is.walks);
    return page.evaluate(() => (window as unknown as Asked).kyriePlaceWalks.says());
  }
  // All that comes over the wire, by its address.
  private static async weighed(page: Page): Promise<Map<string, number>> {
    const came = new Map<string, number>(), named = new Map<string, string>();
    const net = await page.context().newCDPSession(page);
    net.on('Network.responseReceived', ({ requestId, response: { url } }) => { named.set(requestId, url); });
    net.on('Network.loadingFinished', ({ requestId, encodedDataLength: long }) => {
      const url = named.get(requestId) ?? '';
      came.set(url, (came.get(url) ?? 0) + long);
    });
    await net.send('Network.enable');
    return came;
  }
  private static weight(came: ReadonlyMap<string, number>, kind: string): Fetched {
    const own = [...came].filter(([url]) => url.includes(`/made/${kind}`));
    return { all: this.sum([...came]), own: this.sum(own) };
  }
  private static sum(all: readonly (readonly [string, number])[]): number {
    return all.reduce((n, [, long]) => n + long, 0);
  }
  // The value that so much of them are under.
  private static at(all: readonly number[], part: number): number {
    return [...all].sort((a, b) => a - b)[Math.min(all.length - 1, Math.floor(all.length * part))] ?? NaN;
  }
  // In the middle, at nine in ten, and at 99 in a hundred.
  private static spread(all: readonly number[]): string {
    return all.length ? [0.5, 0.9, 0.99].map(part => this.at(all, part).toFixed(1)).join(' / ') : 'not told';
  }
  // In the middle, and the most there ever were.
  private static most(all: readonly number[]): string {
    return [0.5, 1].map(part => Math.round(this.at(all, part))).join(' / ');
  }
  private static frames(frames: readonly Walked[]): object {
    const sight = (['draws', 'triangles', 'people', 'things', 'fires', 'water', 'spared'] as const)
      .map(of => [of, this.most(frames.map(f => f[of]))]);
    return { ...Object.fromEntries(sight) as object, 'page ms': this.spread(frames.map(f => f.page)),
      'of it painting': this.spread(frames.map(f => f.paint)),
      'card ms': this.spread(frames.flatMap(f => f.card ?? [])),
      'over 33 ms': `${frames.filter(f => f.gap > 33.5).length} of ${frames.length}` };
  }
  private static row({ squares, stood, fetched, more, stops }: Place): object {
    return { squares, 'MB to stand': this.mb(fetched), 'MB walked': this.mb(more),
      's to stand': (stood / 1000).toFixed(1), ...this.frames(stops.flatMap(s => s.frames)),
      'worst at': this.worst(stops) };
  }
  // The stop from which the most triangles were seen, by its square and by the block of 16 by 16 that this is in.
  private static worst(stops: readonly Stop[]): string {
    const [{ at }] = [...stops].sort((a, b) => this.dearest(b) - this.dearest(a)) as [Stop];
    return `${at.map(Math.floor).join()} in ${at.map(n => Math.floor(n / 16)).join()}`;
  }
  private static dearest({ frames }: Stop): number { return Math.max(0, ...frames.map(f => f.triangles)); }
  private static mb({ own, all }: Fetched): string { return [own, all].map(n => (n / 1e6).toFixed(1)).join(' of '); }
  private static parts({ at, costs }: Stop): void {
    if (!costs) { return; }
    const both = [...costs].map(({ name, thread = 0, card = 0 }) => ({ name, page: thread, card }));
    console.log(`at ${at.map(Math.round).join()}, in the middle of its frames, in milliseconds`);
    console.table(both.sort((a, b) => b.page + b.card - a.page - a.card).slice(0, 10));
  }
  private static stops({ kind, stops }: Place): void {
    console.table(Object.fromEntries(stops.map(({ at, frames }) =>
      [`${kind} ${at.map(Math.round).join()}`, this.frames(frames)])));
  }
}
await PlaceWalks.start();

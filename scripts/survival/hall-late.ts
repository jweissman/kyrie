import '../../src/boot/preload';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { chromium, type Browser, type Page } from 'playwright-core';
import { SiteBuild } from '../../src/cli/site-build';
import { HallDraws } from '../../src/survival/hall-draws';
import { HallKept, type Kept } from '../../src/survival/hall-kept';
import { HallRun } from '../../src/survival/hall-run';
import { HallSpace } from '../../src/survival/hall-space';
import type { Place } from '../../src/survival/hall-types';
import { ArenaSheets } from '../../src/topology/arenas/arena-sheets';
import type { ArenaGround } from '../../web/arenas/arena-ground';
import { HallRoom, type Floor } from '../../web/arenas/hall/hall-room';
import { ArenaBook } from '../arenas/arena-book';
import { ArmsHand } from './arms-hand';
import { HallBuilds } from './hall-builds';
import { HallBudget, type Spread } from './hall-budget';
import { HallHand } from './hall-hand';
import { HallLateNames } from './hall-late-names';
import type { Late, Says, Seen, Took } from './hall-late-page';

// The hall at the sixteenth level, or at the last, with the crowd, the gold and the spells of that time, from a real
// run (OR-14344): for whoever judges what is seen or felt there, and for the measure of it. It is built anew from this
// tree each time, so that it shows what the tree has.
//   bun scripts/survival/hall-late.ts plays              an address to play it at
//   bun scripts/survival/hall-late.ts shows <folder>     a hand plays it: a picture each half second, twelve of them
//   bun scripts/survival/hall-late.ts measures           a hand plays it: how long its frames take, in under a minute
//   bun scripts/survival/hall-late.ts seen               a hand plays it: whether whoever plays is seen in every frame
//   bun scripts/survival/hall-late.ts holds              the same at both levels, and which part is over its budget
//   bun scripts/survival/hall-late.ts keeps              the run written again (hall-late.json), once the rules change
// --level=<16|30>; --update with holds: what it takes less of than it did is held to that from now on (HallBudget).
// --in=<a kind of arena>: the same run in another place, all of it moved there.
//   --names   and which of the page's functions take the most of it
// --pictures=<a built site that has the arenas drawn>, out/site if none is told; --spells=<by their ids, with commas>;
// --first=<one of them>, which goes off as one goes, in place of the missile;
// --build=<fire|shield|many>, a mage of the fifteenth level who went that one way (HallBuilds); --as=warrior, for one
// who fights with arms, by a run of their own (hall-late-warrior.json); --whole, so that no blow brings them down;
// --lights=off; --seconds=<so long>; --size=1622x1138; --port=<number>; --worst=<a png of the frame in which they are
// seen least>.
class HallLate {
  private static readonly as = process.argv.includes('--as=warrior') ? 'warrior' : 'mage';
  private static readonly levels = [16, 30];
  private static level = Number(this.told('level') ?? 16);
  private static get kept(): string {
    return join(import.meta.dir, `hall-late${this.as === 'mage' ? '' : `-${this.as}`}${
      this.level === 16 ? '' : `-${this.level}`}.json`);
  }
  // Whether the dearest of its functions are told by name too, in which it is slower.
  private static readonly names = process.argv.includes('--names');
  private static told(name: string): string | undefined {
    return process.argv.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3);
  }
  static async start(): Promise<void> {
    const what = process.argv[2];
    if (what === 'keeps') { await this.keeps(); return; }
    if (!['plays', 'shows', 'seen', 'measures', 'holds'].includes(what!)) { throw new Error('plays, shows, seen, measures, holds or keeps'); }
    const site = await mkdtemp(join(tmpdir(), 'kyrie-late-'));
    try {
      await SiteBuild.hall(site, !this.names);
      if (what === 'holds') { await this.holds(site); } else { await this.does(site, what!); }
    } finally { await rm(site, { recursive: true, force: true }); }
  }
  private static async does(site: string, what: string): Promise<void> {
    const serve = await this.serves(site, what !== 'plays');
    const where = this.told('in');
    const at = `http://localhost:${serve.port}/arenas/hall/index.html?key=late&as=${this.as}${where ? `&in=${where}` : ''}`;
    if (what === 'plays') { console.log(at); await new Promise(done => { process.once('SIGINT', done); }); }
    else {
      const does = { shows: this.shows, seen: this.sees }[what] ?? this.measures;
      await this.browses(at, does.bind(this));
    }
    await serve.stop(true);
  }
  // Both levels, one after the other, and whether each part is within its budget (DR-744).
  private static async holds(site: string): Promise<void> {
    for (const level of this.levels) { this.level = level; await this.does(site, 'holds'); }
    const over = await this.budget.told(process.argv.includes('--update'));
    if (over) { throw new Error(over); }
  }
  private static readonly budget = new HallBudget();
  // A run by a simple hand to the level, and half a minute on; or, at the last, whose crowd comes all at once and is
  // not followed by another, to whenever the most of them are close. It is not hurt, or it would hardly come so far.
  private static async keeps(): Promise<void> {
    const room = HallRoom.told(ArenaSheets.sheet(ArenaBook.all.laid('hall-of-the-tree', 'one')));
    const ground = HallRoom.ground(room), run = new HallRun('late', ground, room, this.as),
      { fighter } = run.fight.player;
    const hand = this.hand(run, ground, room.start), draws = new HallDraws('late:hand');
    let most = 0, best: Kept | undefined;
    for (let after = 0; after < 900; after += run.level >= this.level ? 1 : 0) {
      const { at, hand: does } = hand.next(() => draws.of('takes', run.level));
      const said = run.on(at, does);
      if (hand instanceof ArmsHand) { hand.heard(said); }
      fighter.hp = fighter.maxHp;
      if (run.over) { if (best) { break; } throw new Error('The run ended before it was kept'); }
      const close = run.last ? run.fight.foes.filter(f => HallSpace.far(f.at, at) < 14).length : 0;
      if (close > most) { [most, best] = [close, HallKept.of(run)]; }
    }
    const kept = best ?? HallKept.of(run);
    await Bun.write(this.kept, `${JSON.stringify(kept).replaceAll('],[', '],\n[')}\n`);
    console.log(`level ${kept.level}, ${kept.foes.length} foes, ${kept.gold.length} gold, ${kept.spells.join(', ')}`);
  }
  private static hand(run: HallRun, ground: ArenaGround, start: Place): HallHand | ArmsHand {
    if (this.as === 'warrior') { return new ArmsHand('scythe', run, { ground, start }); }
    const hand = new HallHand('keeps', run, ground, start);
    hand.home = start;
    // The spells that there is the most to see of.
    hand.leaves = ['force_shield', 'web'];
    return hand;
  }
  private static async serves(site: string, hand: boolean): Promise<ReturnType<typeof Bun.serve>> {
    const pictures = resolve(this.told('pictures') ?? 'out/site'), kept = await Bun.file(this.kept).json() as Kept;
    if (!await Bun.file(join(pictures, 'arenas/made/arenas.js')).exists()) {
      throw new Error(`No arena is drawn in ${pictures}: name a built site by --pictures`);
    }
    const build = this.told('build'), from = build ? HallBuilds.of(build, kept) : kept;
    const holds = process.argv[2] === 'holds', whole = holds || process.argv.includes('--whole');
    const spells = this.told('spells')?.split(',') ?? (holds ? HallBudget.spells : undefined);
    const first = this.told('first') as Kept['primary'];
    const late: Late = { kept: { ...this.moved(from), ...spells && { spells }, ...first && { primary: first },
      ...whole && { whole } }, hand };
    const page = await Bun.build({ entrypoints: [join(import.meta.dir, 'hall-late-page.ts')], target: 'browser',
      format: 'iife' });
    const script = `self.kyrieLate=${JSON.stringify(late)};${await page.outputs[0]!.text()}`;
    return Bun.serve({ port: Number(this.told('port') ?? 0),
      fetch: this.answers.bind(this, { site, pictures, script }) });
  }
  // A run that was kept in one place, as it would be in another: about its start, each where they can stand.
  private static moved(kept: Kept): Kept {
    const where = this.told('in');
    if (!where) { return kept; }
    const room = HallRoom.sheet(where, kind => ArenaSheets.sheet(ArenaBook.all.laid(kind, 'one')));
    const to = this.stood.bind(this, room, HallRoom.ground(room), kept.at);
    return { ...kept, at: to(kept.at), gold: kept.gold.map(to),
      foes: kept.foes.map(([kind, great, n, px, py, hp]) => [kind, great, n, ...to([px, py]), hp]),
      things: kept.things.map(([of, px, py]) => [of, ...to([px, py])]) };
  }
  private static stood({ start: [a, b], wide, tall }: Floor, ground: ArenaGround, [x, y]: Place,
    [px, py]: Place): [number, number] {
    const at = [Math.max(2, Math.min(wide - 2, px - x + a)), Math.max(2, Math.min(tall - 2, py - y + b))] as const;
    // Over a wall or past an edge there, they are as near to it as there is a floor, on the way to the start.
    for (let part = 0; part < 1; part += 0.04) {
      const to = ground.stood([at[0] + (a - at[0]) * part, at[1] + (b - at[1]) * part]);
      if (!ground.stopped(to)) { return to; }
    }
    return [a, b];
  }
  // What was built, with the page's own part of this after it; and the pictures as they are.
  private static async answers({ site, pictures, script }: Record<'site' | 'pictures' | 'script', string>,
    request: Request): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname === '/late.js') { return new Response(script, { headers: { 'content-type': 'text/javascript' } }); }
    // The page's own colours, which are not of what is built for the arenas alone: without them its rings are black.
    if (pathname === '/foundations.css') {
      return new Response(Bun.file(join(SiteBuild.root, 'web/reader/foundations.css')));
    }
    const own = await SiteBuild.serve(site, request);
    if (pathname === '/arenas/hall/hall-rules.js') { return new Response(`${await own.text()};${this.watched}`, own); }
    if (pathname !== '/arenas/hall/index.html') { return own.ok ? own : SiteBuild.serve(pictures, request); }
    return new Response((await own.text()).replace('</body>', '<script src="../late.js"></script></body>'),
      { headers: { 'content-type': 'text/html' } });
  }
  // What is put after the worker's own script: once it is told that it is watched, it tells how long each tick took it.
  private static readonly watched = `(() => { const hears = self.onmessage; let on = false; self.onmessage = e => {
    if (e.data.watched) { on = true; return; }
    const began = performance.now(); hears(e);
    if (on && e.data.trod) { self.postMessage({ tookEach: (performance.now() - began) / e.data.trod.length }); } }; })();`;
  private static async browses(at: string, does: (page: Page) => Promise<void>): Promise<void> {
    const path = process.env.KYRIE_CHROMIUM, [width,
      height] = (this.told('size') ?? '1622x1138').split('x').map(Number);
    const browser: Browser = await chromium.launch({ ...path && { executablePath: path },
      args: ['--enable-gpu', '--use-angle=gl', '--ignore-gpu-blocklist'] });
    try {
      const page = await browser.newPage({ viewport: { width: width!, height: height! } });
      page.on('pageerror', e => { console.error(e.stack); });
      await page.goto(at);
      if (this.told('lights') === 'off') { await this.darkens(page); }
      await this.lasts(page, 1);
      await does(page);
    } finally { await browser.close(); }
  }
  // Once they are lit they are put out, by the key that whoever plays has for it.
  private static async darkens(page: Page): Promise<void> {
    await page.waitForFunction(() => (window as unknown as LateWindow).kyrieLatePage.says().lit, null,
      { timeout: 30000 });
    await page.keyboard.press('x');
  }
  // Until the run that was kept has gone on for so many seconds.
  private static async lasts(page: Page, seconds: number): Promise<void> {
    await page.waitForFunction(least => (window as unknown as LateWindow).kyrieLatePage.says().tick > least,
      (await Bun.file(this.kept).json() as Kept).tick + seconds * 30, { timeout: 60000 });
  }
  private static async shows(page: Page): Promise<void> {
    const to = resolve(process.argv[3] ?? 'out/late'), many = Number(this.told('seconds') ?? 6) * 2;
    await mkdir(to, { recursive: true });
    for (let i = 0; i < many; i++) {
      await page.screenshot({ path: join(to, `late-${String(i).padStart(2, '0')}.png`) });
      await page.waitForTimeout(500);
    }
    console.log(to);
  }
  // Whoever plays is found at every moment, by their own colour if by nothing else (the lead, 1 January): in each frame
  // so many points of it at the least, for each thousand that there are to a square.
  private static readonly least = 50;
  private static async sees(page: Page): Promise<void> {
    await this.asks(page);
    await page.waitForTimeout(Number(this.told('seconds') ?? 12) * 1000);
    const { points, worst } = await this.asks(page), to = this.told('worst');
    const unit = await page.evaluate(() => (window as unknown as LateWindow).kyrieHall.lens.scale);
    const least = this.least * unit ** 2 / 1000, lost = points.filter(n => n < least).length;
    console.log(`${points.length} frames, ${lost} of them with fewer than ${least.toFixed(0)} points`);
    console.table({ points: this.spread(points.map(n => -n)) });
    if (to && worst) { await Bun.write(to, Buffer.from(worst.split(',')[1]!, 'base64')); }
    if (!points.length || lost) { process.exitCode = 1; }
  }
  private static async asks(page: Page): Promise<Seen> {
    return page.evaluate(() => (window as unknown as LateWindow).kyrieLatePage.seen());
  }
  private static async says(page: Page): Promise<Says> {
    return page.evaluate(() => (window as unknown as LateWindow).kyrieLatePage.says());
  }
  private static async measures(page: Page): Promise<void> {
    await this.says(page);
    await (this.names ? HallLateNames.told(page, this.long) : page.waitForTimeout(this.long));
    const { took, answers, ticks, lives, lit } = await this.says(page);
    await page.evaluate(() => { (window as unknown as LateWindow).kyrieLatePage.whole(true); });
    await page.waitForTimeout(4000);
    const whole = await page.evaluate(() => (window as unknown as LateWindow).kyrieLatePage.whole(false));
    console.table({ 'the card, as one span': this.spread(whole) });
    await page.evaluate(() => { (window as unknown as LateWindow).kyrieLatePage.costs(true); });
    await page.waitForTimeout(5000);
    const costs = await page.evaluate(() => (window as unknown as LateWindow).kyrieLatePage.costs());
    const [load] = (await Bun.file('/proc/loadavg').text()).split(' ');
    console.log(`level ${this.level}, lights ${lit ? 'on' : 'off'}, ${took.length} frames, ${lives} lives, load ${load}`);
    const rows = Object.fromEntries((['gap', 'script', 'play', 'scene', 'paint'] as const)
      .map(name => [name, this.spread(took.map(t => t[name]))]));
    console.table({ ...rows, answers: this.spread(answers), rules: this.spread(ticks) });
    this.grows(took);
    this.longest(took);
    console.table(costs.filter(c => (c.thread ?? 0) + (c.card ?? 0) > 0.05)
      .map(c => ({ part: c.is, thread: c.thread?.toFixed(2), card: c.card?.toFixed(2) })));
    const thread = costs.reduce((n, c) => n + (c.thread ?? 0), 0), card = costs.reduce((n, c) => n + (c.card ?? 0), 0);
    console.log(`painter: thread ${thread.toFixed(1)} ms, card ${card.toFixed(1)} ms`);
    this.budget.takes(this.level, { script: rows.script!, card, rules: this.spread(ticks),
      gaps: took.map(t => t.gap) });
  }
  // When the longest waits came, and how long the script of the frame before each took: a wait that no script explains
  // is the browser's, the card's or the machine's.
  private static longest(took: readonly Took[]): void {
    let at = 0;
    const all = took.map(({ gap }, i) => ({ seconds: ((at += gap) / 1000).toFixed(1), gap: gap.toFixed(0),
      before: took[i - 1]?.script.toFixed(1) }));
    console.table(all.sort((a, b) => Number(b.gap) - Number(a.gap)).slice(0, 5));
  }
  private static get long(): number { return Number(this.told('seconds') ?? 30) * 1000; }
  private static spread(all: readonly number[]): Spread {
    const sorted = [...all].sort((a, b) => a - b);
    return Object.fromEntries(([['middle', 0.5], ['9 in 10', 0.9], ['99 in 100', 0.99], ['worst', 1]] as const)
      .map(([name, part]) => [name, Number((sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * part))] ?? 0)
        .toFixed(1))])) as unknown as Spread;
  }
  // What a frame's script takes with the fewest and with the most of each thing there, a quarter of the frames each.
  private static grows(took: readonly Took[]): void {
    const quarter = Math.floor(took.length / 4);
    console.table(Object.fromEntries(Object.keys(took[0]?.is ?? {}).map(name => {
      const by = [...took].sort((a, b) => a.is[name]! - b.is[name]!);
      const [few, most] = [by.slice(0, quarter), by.slice(-quarter)];
      return [name, { few: this.mean(few.map(t => t.is[name]!)), most: this.mean(most.map(t => t.is[name]!)),
        'script, few': this.mean(few.map(t => t.script)), 'script, most': this.mean(most.map(t => t.script)) }];
    })));
  }
  private static mean(of: readonly number[]): number {
    return Number((of.reduce((a, b) => a + b, 0) / (of.length || 1)).toFixed(1));
  }
}
interface LateWindow { kyrieHall: { lens: { scale: number } }; kyrieLatePage: { says(): Says; seen(): Seen;
  whole(on: boolean): number[]; costs(on?: boolean): { is: string; thread?: number; card?: number }[] } }
if (import.meta.main) { await HallLate.start(); }

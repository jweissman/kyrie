import '../../src/boot/preload';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { chromium, type Browser, type Frame, type Page } from 'playwright-core';
import { SiteBuild } from '../../src/cli/site-build';
import type { Kept } from '../../src/survival/hall-kept';
import { HandToEyeKept, type HandKept, type Line } from './hand-to-eye-kept';
import { HandToEyeReads, type Pressed, type Read, type Reading, type Seen } from './hand-to-eye-reads';

type Point = readonly [number, number];
type Key = readonly ['down' | 'up' | 'press', string];
interface Said { seen: Seen[]; keys: Pressed[] }

// From the key to the changed picture (DR-744, OR-14392): each thing that a hand does in the castle and in the basement
// under it, done by real keys in a browser with a card, and timed until it is shown. 50 ms for what a hand does, 100
// for an answer.
//   bun scripts/arenas/hand-to-eye.ts makes <folder>                     the site built, by itself
//   scripts/machine/alone.sh bun scripts/arenas/hand-to-eye.ts castle    or basement, life, title, or opening
// --site=<that folder>, or it is built each time; --pictures=<a built site that has the arenas drawn>, out/site if none
// is told; --tries=<so many of each>; --size=1622x1138; --json=<file>. Whatever is slower than it was kept at
// (hand-to-eye.json) is told, and the command fails by it; --update keeps whatever is quicker, and nothing slower.
class HandToEye {
  // late: how many pictures may stand over 25 ms of all those in the first six seconds.
  private static readonly lines = { hand: 50, answer: 100, opening: 5000, late: 5 } as const;
  private static readonly all: Line[] = [];
  private static site = '';
  private static pictures = '';
  private static told(name: string): string | undefined {
    return process.argv.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3);
  }
  private static get tries(): number { return Number(this.told('tries') ?? 6); }
  static async start(): Promise<void> {
    const what = process.argv[2] ?? '';
    if (what === 'makes') { await SiteBuild.site(resolve(process.argv[3]!)); return; }
    const { castle, basement, life, title, opening } = this, does = { castle, basement, life, title, opening }[what];
    if (!does) { throw new Error('makes, castle, basement, life, title or opening'); }
    const own = this.told('site'), site = own ?? await mkdtemp(join(tmpdir(), 'kyrie-hand-'));
    [this.site, this.pictures] = [resolve(site), resolve(this.told('pictures') ?? 'out/site')];
    try {
      if (!own) { await SiteBuild.site(site); }
      // Each opening is in a browser of its own, for a card keeps the programs that it has once made.
      for (let i = what === 'opening' ? this.tries : 1; i > 0; i--) {
        await this.browses(does.bind(this)).catch((e: unknown) => { this.tells(); throw e; });
      }
      this.tells();
    } finally { if (!own) { await rm(site, { recursive: true, force: true }); } }
    const json = this.told('json');
    if (json) { await Bun.write(json, JSON.stringify(this.all, null, 1)); }
    await this.holds();
  }
  private static async holds(): Promise<void> {
    const file = Bun.file(join(import.meta.dir, 'hand-to-eye.json')), now = HandToEyeKept.of(this.all);
    const kept = (await file.exists() ? await file.json() : {}) as HandKept, over = HandToEyeKept.over(kept, now);
    for (const one of over) { console.error(`SLOWER: ${one}`); }
    if (over.length) { process.exitCode = 1; }
    if (process.argv.includes('--update')) {
      const all = Object.entries(HandToEyeKept.lowered(kept, now))
        .map(each => `  ${each.map(e => JSON.stringify(e)).join(': ')}`);
      await Bun.write(file, `{\n${all.join(',\n')}\n}\n`);
    }
  }
  private static async answers(r: Request): Promise<Response> {
    const own = await SiteBuild.serve(this.site, r);
    return own.ok ? own : SiteBuild.serve(this.pictures, r);
  }
  private static async browses(does: (page: Page, at: string) => Promise<void>): Promise<void> {
    if (!await Bun.file(join(this.pictures, 'arenas/made/arenas.js')).exists()) {
      throw new Error(`No arena is drawn in ${this.pictures}: name a built site by --pictures`);
    }
    const serve = Bun.serve({ port: 0, fetch: this.answers.bind(this) });
    const path = process.env.KYRIE_CHROMIUM, [width, height] = (this.told('size') ?? '1622x1138').split('x').map(Number);
    const browser: Browser = await chromium.launch({ ...path && { executablePath: path },
      args: ['--enable-gpu', '--use-angle=gl', '--ignore-gpu-blocklist'] });
    try {
      const page = await browser.newPage({ viewport: { width: width!, height: height! } });
      page.on('pageerror', e => { console.error(e.stack); });
      const script = await Bun.build({ entrypoints: [join(import.meta.dir, 'hand-to-eye-page.ts')], target: 'browser',
        format: 'iife' });
      await page.addInitScript({ content: await script.outputs[0]!.text() });
      await does(page, `http://localhost:${serve.port}`);
    } finally { await browser.close(); await serve.stop(true); }
  }
  private static async says(on: Page | Frame): Promise<Said> {
    return on.evaluate(() => (window as unknown as Asked).kyrieHandToEye.says());
  }
  // One act: some keys, and what was seen until so long after them. Each thing is read from the last of them.
  private static async act(page: Page, { keys, long, reads }: { keys: readonly Key[]; long: number;
    reads: Readonly<Record<string, Reading>> }, where: Pick<Line, 'place' | 'line'>): Promise<void> {
    for (const [what, key] of keys) { await page.keyboard[what](key); }
    await page.waitForTimeout(long);
    this.reads(await this.says(page), keys.at(-1), reads, where);
  }
  private static reads({ seen, keys }: Said, key: Key | undefined, reads: Readonly<Record<string, Reading>>,
    where: Pick<Line, 'place' | 'line'>): void {
    const [what, name] = key ?? ['down', 'e'];
    const code = { Space: 'Space', 1: 'Digit1', 2: 'Digit2' }[name] ?? `Key${name.toUpperCase()}`;
    const heard = `${what === 'up' ? 'keyup' : 'keydown'} ${code}`, when = keys.findLast(k => k.what === heard)?.when;
    if (when === undefined) { throw new Error(`No ${heard} was heard: ${keys.map(k => k.what).join(', ')}`); }
    const read = new HandToEyeReads(seen, when);
    for (const [act, how] of Object.entries(reads)) { this.keeps({ ...where, act }, read.reads(how)); }
  }
  private static keeps({ place, act, line }: Omit<Line, 'reads'>, read: Read): void {
    const had = this.all.find(l => l.place === place && l.act === act);
    if (had) { had.reads.push(read); } else { this.all.push({ place, act, line, reads: [read] }); }
  }
  // Until all of some things are so of where one is: nothing is under way, and a signature is as full as is told.
  private static async until(on: Page | Frame, so: Partial<Still>, most = 30000): Promise<void> {
    const began = performance.now();
    for (;;) {
      const still = await this.still(on), { ready = 0, ...rest } = so;
      const as = Object.entries(rest).every(([k, v]) => still[k as keyof Still] === v);
      if (still.ready >= ready && !still.passing && as) {
        return;
      }
      if (performance.now() - began > most) { throw new Error(`It never came to be: ${JSON.stringify({ so, still })}`); }
      await on.waitForTimeout(50);
    }
  }
  // Walking, turned about as far as they came, and let stand; and a blow. All of them in any place where somebody
  // walks.
  private static async walks(page: Page, place: string, kept?: Kept): Promise<void> {
    const east: Point = [1, 0], west: Point = [-1, 0], where = { place, line: this.lines.hand };
    for (let i = 0; i < this.tries; i++) {
      // Each time from the same crowd, where there is one, so that no level is come to on the way.
      if (kept) { await this.opens(page, kept); }
      await page.waitForTimeout(600 + i * 7);
      await this.says(page);
      await page.waitForTimeout(200);
      await this.act(page, { keys: [['down', 'd']], long: 500, reads: this.both('start', 'starts', east) }, where);
      await this.act(page, { keys: [['up', 'd'], ['down', 'a']], long: 500, reads: this.both('turn', 'turns', west) },
        where);
      // In a crowd the view is shaken by whatever strikes them, long after they stand.
      const { 'stop, the view': view, ...own } = this.both('stop', 'stops', west);
      const reads = { ...own, ...!kept && { 'stop, the view': view! } };
      await this.act(page, { keys: [['up', 'a']], long: 1200, reads }, where);
      await this.act(page, { keys: [['press', 'Space']], long: 1100, reads: { strike: { does: 'struck' } } }, where);
    }
  }
  private static both(act: string, does: 'starts' | 'turns' | 'stops', way: Point): Record<string, Reading> {
    return { [`${act}, who walks`]: { does, of: 'at', way }, [`${act}, the view`]: { does, of: 'view', way } };
  }
  private static async stands(page: Page, name: string): Promise<void> {
    if (!await page.evaluate(n => (window as unknown as Asked).kyrieHandToEye.stands(n), name)) {
      throw new Error(`There is no standing by ${name}`);
    }
    // As long as the ten squares before a way are walked, in which what it leads to is made ready (ArenaPlay.near).
    await page.waitForTimeout(1500);
    await this.says(page);
    await page.waitForTimeout(150);
  }
  private static async by(page: Page, way: string): Promise<string> {
    const name = await page.evaluate(w => (window as unknown as Asked).kyrieHandToEye.by(w), way);
    if (!name) { throw new Error(`No way ${way} is here`); }
    return name;
  }
  // A way gone through by its key, from where one stands before it: the first time, and every time after it.
  private static async through(page: Page, way: string, to: string, act: string): Promise<void> {
    await this.stands(page, await this.by(page, way));
    const had = this.all.some(l => l.place === 'castle' && l.act.startsWith(act)), { place: was } = await this.still(page);
    await page.keyboard.press('e');
    await this.until(page, { place: to });
    if (was === to) { throw new Error(`${way} leads nowhere`); }
    await page.waitForTimeout(1200);
    const said = await this.says(page), name = `${act}, ${had ? 'again' : 'the first time'}`;
    this.reads(said, ['down', 'e'], { [name]: { does: 'goes', to } }, { place: 'castle', line: this.lines.answer });
    const there = said.seen.slice(said.seen.findIndex(s => s.place === to && s.light > 0.9));
    this.keeps({ place: 'castle', act: `${name}: the longest picture after`, line: this.lines.hand },
      HandToEyeReads.evenly(there, 2000).longest);
  }
  private static async still(on: Page | Frame): Promise<Still> {
    return on.evaluate(() => (window as unknown as Asked).kyrieHandToEye.still);
  }
  private static async castle(page: Page, at: string): Promise<void> {
    await page.goto(`${at}/arenas/index.html`);
    await this.until(page, { place: 'hall-of-the-tree', lit: true });
    await page.waitForTimeout(2500);
    await this.walks(page, 'castle');
    const answer = { place: 'castle', line: this.lines.answer };
    for (let i = 0; i < this.tries; i++) {
      await this.stands(page, 'hall/crystal_mage');
      for (const [key, act] of [['e', 'e on a thing'], ['2', 'a word chosen']] as const) {
        await this.act(page, { keys: [['press', key]], long: 500, reads: { [act]: { does: 'said' } } }, answer);
      }
    }
    for (let i = 0; i < 3; i++) {
      await this.through(page, 'gate_2', 'great-hall', 'a door');
      await this.through(page, 'gate_1', 'hall-of-the-tree', 'a door back');
      await this.through(page, 'stair', 'under-the-hall', 'a stair down');
      await this.through(page, 'up', 'hall-of-the-tree', 'a stair up');
      await this.through(page, 'near_stair', 'run', 'down to the run');
      await this.rises(page);
    }
  }
  // Up out of the run, by walking on to the stair that one stands before.
  private static async rises(page: Page): Promise<void> {
    await this.says(page);
    await page.keyboard.down('d');
    await page.waitForTimeout(400);
    await page.keyboard.up('d');
    await page.keyboard.down('a');
    await this.until(page, { place: 'hall-of-the-tree' });
    await page.keyboard.up('a');
    await page.waitForTimeout(800);
    const { seen } = await this.says(page), dark = seen.findIndex(s => s.light < 0.97);
    const key = seen[dark - 1]?.shown ?? 0;
    this.keeps({ place: 'castle', act: 'up from the run', line: this.lines.answer },
      new HandToEyeReads(seen, key).reads({ does: 'goes', to: 'hall-of-the-tree' }));
  }
  // The run that is kept late, brought over to this floor, or one that is all but at its next level.
  private static async kept({ level, full }: { level?: number; full?: true } = {}): Promise<Kept> {
    const late = await Bun.file(join(import.meta.dir, '../survival/hall-late.json')).json() as Kept;
    const at: Point = [44, 44], [x, y] = [at[0] - late.at[0], at[1] - late.at[1]];
    const gold = Array.from({ length: full ? 560 : 60 }, (): Point => [at[0] + 0.3, at[1]]);
    if (level) {
      return { tick: 3000, at, level, got: 0, spells: [], found: [], foes: [], things: [], gold, whole: true };
    }
    return { ...late, at, whole: true, got: 0, things: [], gold: full ? gold : [],
      foes: late.foes.map(([kind, great, n, a, b, hp]) => [kind, great, n, a + x, b + y, hp] as const) };
  }
  private static async opens(page: Page, kept: Kept): Promise<void> {
    await page.evaluate(k => { (window as unknown as Asked).kyrieHandToEye.opens(k); }, kept);
    await page.waitForTimeout(100);
  }
  private static async basement(page: Page, at: string): Promise<void> {
    await page.goto(`${at}/arenas/index.html#run`);
    await this.until(page, { place: 'run', lit: true });
    await page.waitForTimeout(1500);
    for (let i = 0; i < this.tries; i++) { await this.level(page, 2 + i); }
    await this.walks(page, 'basement', await this.kept());
    for (let i = 0; i < this.tries; i++) {
      await this.opens(page, await this.kept({ full: true }));
      await this.until(page, { ready: 1 });
      await this.says(page);
      await page.waitForTimeout(150);
      await this.act(page, { keys: [['press', 'q']], long: 600, reads: { signature: { does: 'signed' } } },
        { place: 'basement', line: this.lines.hand });
    }
  }
  // A level come to, and one of its cards taken as soon as it is seen, and as soon again as a hand could.
  private static async level(page: Page, level: number): Promise<void> {
    const where = { place: 'basement', line: this.lines.answer }, kept = await this.kept({ level });
    for (const [after, name] of [[60, 'a card taken at once'], [500, 'a card taken']] as const) {
      await this.opens(page, kept);
      await this.until(page, { offers: true });
      await page.waitForTimeout(after);
      await this.act(page, { keys: [['press', '1']], long: 500, reads: { [name]: { does: 'said' } } }, where);
    }
  }
  // Somebody spoken with in a life, whose talk is the game's own page over the floor: a first sign may be on either.
  private static async life(page: Page, at: string): Promise<void> {
    await page.goto(`${at}/mono.html?walked&campaign=data/campaigns/dun-rierdan.campaign.json`);
    await this.shows(page, 'floor');
    const floor = page.frames().find(f => f.url().includes('arenas/'))!;
    await this.until(floor, { lit: true });
    await page.waitForTimeout(4000);
    for (let i = 0; i < this.tries; i++) {
      await this.asks(page, floor, { key: 'e', from: 'keydown KeyE', act: 'e on a person' });
      await this.shows(page, 'talk');
      await this.asks(page, floor, { key: '1', from: 'keydown Digit1', act: 'a word chosen' });
      await page.keyboard.press('Escape');
      await this.shows(page, 'floor');
      await page.waitForTimeout(1500);
    }
  }
  private static async shows(page: Page, what: string): Promise<void> {
    await page.waitForFunction(w => document.documentElement.getAttribute('data-walked') === w, what, { timeout: 120000 });
  }
  private static async asks(page: Page, floor: Frame,
    { key, from, act }: Record<'key' | 'from' | 'act', string>): Promise<void> {
    await page.waitForTimeout(1200);
    await Promise.all([this.says(page), this.says(floor)]);
    await page.waitForTimeout(150);
    await page.keyboard.press(key);
    await page.waitForTimeout(2500);
    const both = await Promise.all([this.says(page), this.says(floor)]);
    const { when } = both.flatMap(b => b.keys).findLast(k => k.what === from)!;
    const [over, under] = both.map(b => new HandToEyeReads(b.seen, when).reads({ does: 'said' })) as [Read, Read];
    const signs = [over, under].flatMap(r => r.sign ?? []), sign = signs.length ? Math.min(...signs) : undefined;
    this.keeps({ place: 'life', act, line: this.lines.answer }, { ...over, sign });
  }
  // The castle's page opened as nobody has opened it before, by whoever holds a key down from the first: until it is
  // seen and walked in, and how evenly it goes from then on.
  private static async opening(page: Page, at: string): Promise<void> {
    await page.goto(`${at}/arenas/index.html`);
    await page.keyboard.down('d');
    await page.waitForTimeout(14000);
    await page.keyboard.up('d');
    const { seen } = await this.says(page), began = await page.evaluate(() => performance.timeOrigin);
    const { shown, longest, late } = new HandToEyeReads(seen, began).opening(), { lines } = this;
    this.keeps({ place: 'opening', act: 'the hall seen, and walked in', line: lines.opening }, shown);
    this.keeps({ place: 'opening', act: 'the longest picture after', line: lines.hand }, longest);
    this.keeps({ place: 'opening', act: HandToEyeKept.many, line: lines.late }, late);
  }
  // The title's sword, pressed as soon as the title is there, and once it has stood a while; and then a step.
  private static async title(page: Page, at: string): Promise<void> {
    for (let i = 0; i < Math.min(3, this.tries); i++) {
      for (const [stood, act] of [[300, 'the sword at once'], [7000, 'the sword']] as const) {
        await page.goto(`${at}/mono.html`);
        const sword = page.locator('[data-action="arenas"]').first();
        await sword.waitFor({ timeout: 60000 });
        await page.waitForTimeout(stood);
        await this.says(page);
        await page.waitForTimeout(200);
        await sword.click();
        await this.sworded(page, act);
      }
    }
  }
  private static async sworded(page: Page, act: string): Promise<void> {
    const floor = await (await page.waitForSelector('.enc-overlay iframe')).contentFrame();
    if (!floor) { throw new Error('The sword opened nothing'); }
    await floor.waitForFunction(() => !!(window as unknown as Asked).kyrieHandToEye.still.place, null,
      { timeout: 60000 });
    const over = await this.says(page), { when } = over.keys.findLast(k => k.what === 'click')!;
    await page.keyboard.down('d');
    await page.waitForTimeout(5000);
    await page.keyboard.up('d');
    const { seen } = await this.says(floor), where = { place: 'title', line: this.lines.answer }, [first] = seen;
    const all = first!.shown > when ? [{ ...first!, shown: when - 1, paints: 0 }, ...seen] : seen;
    this.keeps({ ...where, act }, new HandToEyeReads(over.seen, when).reads({ does: 'said' }));
    for (const [name, does] of [['the hall drawn', 'drawn'], ['the first step', 'stepped']] as const) {
      this.keeps({ ...where, act: `${act}, ${name}` }, new HandToEyeReads(all, when).reads({ does }));
    }
  }
  private static ms(n = Infinity): string { return n === Infinity ? 'never' : String(Math.round(n)); }
  private static row(one: Line): readonly [string, object] {
    const { line, reads } = one;
    const signs = reads.map(r => r.sign ?? Infinity), wholes = reads.map(r => r.whole ?? Infinity);
    const [mid, whole] = [signs, wholes].map(l => HandToEyeReads.middle(l)) as [number, number];
    const worst = Math.max(...signs), behind = reads.flatMap(r => r.behind ?? []);
    return [HandToEyeKept.named(one), { line, 'first sign': this.ms(mid), worst: this.ms(worst), whole: this.ms(whole),
      'worst whole': this.ms(Math.max(...wholes)), 'longest still': this.ms(Math.max(...reads.map(r => r.gap))),
      'points behind': behind.length ? this.ms(HandToEyeReads.middle(behind)) : '', tries: reads.length,
      over: worst > line ? 'OVER' : whole > this.whole && whole < Infinity ? 'whole over' : '' }];
  }
  // And all of it by so long after the key, where that can be.
  private static readonly whole = 250;
  private static tells(): void { console.table(Object.fromEntries(this.all.map(this.row.bind(this)))); }
}
interface Still { place: string; passing: boolean; ready: number; offers: boolean; lit: boolean }
interface Asked { kyrieHandToEye: { says(): { seen: Seen[]; keys: Pressed[] }; stands(name: string): boolean;
  by(way: string): string | undefined; opens(kept: Kept): void; still: Still } }
if (import.meta.main) { await HandToEye.start(); }

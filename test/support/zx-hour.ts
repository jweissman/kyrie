/// <reference lib="dom" />
import type { Page } from 'playwright-core';
import { Rail } from './rail';
import { ZxWalk, type ZxWalkRow } from './zx-walk';

// The Spectrum's first hour, walked as a player meets it (test/spectrum-hour-browser, scripts/spectrum-sheets): the
// title and Options, a life made step by step in the reference country s0, the opening, the first scene, a talk, a
// trade (a ware bought, a thing sold), the character's page, the way to the barrow's stair and down it to the first
// fight, fought through. Every page come to is read as it stands (looked), for the census: which template drew it,
// whether the painted page stood in for it, whether it was blank (no words, no rows, nothing under way),
// and whether anything ran past the screen's side, was cut short or was paged twice (two More…).
export interface ZxPage {
  at: string; template: string | null; where: string; fallback: boolean; blank: boolean;
  overflow: string[];
  rows: number;
  // A likeness's face, where the page holds one (talk, trade, the book): where it stands by the box of words, measured
  // (held: in the cells the box leaves, about their middle across at a desk; over the box on a phone).
  face?: string;
}
export class ZxHour {
  static readonly world = 's0';
  // The life the town and the deep are walked in (town): the reference life, as the first hour's pins make it. No
  // reason named: it begins on the landing of the reference town. It had been named 'herbs', which bound nothing in s0
  // and so began there too, until s0 drew the fever (OR-10361) and a life come with feverwort began on the road into
  // the fever's town, a country away from the deep.
  static readonly life = { campaign: 'world', seed: ZxHour.world, opening: 'none',
    party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] };
  // A talk's leave, or the turn from it to the place's rows (OR-13285), never a reply that begins with the word (the
  // wagoner's "Leave him to it" had been taken for it, and the hour stood in his talk to its end: OR-8748).
  static readonly leave = /^Take your leave$|^Leave it there…$|^Leave$/;
  readonly pages: ZxPage[] = [];
  readonly walk: ZxWalk;
  constructor(readonly page: Page, readonly touch: boolean, readonly each?: (at: string) => Promise<void>) {
    this.walk = new ZxWalk(page, touch);
  }
  // A page read as it stands, once nothing is under way.
  async look(at: string): Promise<ZxPage> {
    await this.page.waitForSelector('.zx:not([aria-busy]), .shell', { timeout: 60000 }).catch(() => undefined);
    await this.page.waitForTimeout(250);
    const read = await this.page.evaluate(() => {
      const zx = document.querySelector<HTMLElement>('.zx'), box = zx?.getBoundingClientRect();
      // The heading is a word of the page: a page that waits is that alone ("Drawing a region…").
      const words = [...document.querySelectorAll('.zx-title, .zx-text')].map(e => e.textContent ?? '').join('').trim();
      const rows = document.querySelectorAll('.zx-row').length;
      const wide = box ? [...document.querySelectorAll<HTMLElement>('.zx-row, .zx-line, .zx-gauge-name, .zx-title')]
        .filter(e => {
          const r = e.getBoundingClientRect();
          // Phone menus use the paper out to the sides of the window (OR-10330).
          // Check both the clipping region and the window. Gauges and
          // ordinary lines still stand on the inner painting grid.
          const menu = e.matches('.zx.phone .zx-row') && e.closest('.zx-box, .zx-actions-region');
          const bounds = menu ? menu.getBoundingClientRect() : box;
          return r.width > 0 && (r.right > Math.min(innerWidth, bounds.right) + 0.5
            || r.left < Math.max(0, bounds.left) - 0.5 || (menu && e.scrollWidth > e.clientWidth + 1));
        })
        .map(e => (e.textContent ?? '').slice(0, 40)) : [];
      // Nothing cut short: a statbox's name (OR-2544), the keys' line at its right or under its box's foot.
      const cut = [...document.querySelectorAll<HTMLElement>('.zx-gauge-name, .zx-foot')].filter(e => {
        const r = e.getBoundingClientRect(), region = e.closest('[data-region]')?.getBoundingClientRect();
        return e.scrollWidth > e.clientWidth + 1 || (r.height > 0 && !!region && r.bottom > region.bottom + 0.5);
      }).map(e => `cut: ${(e.textContent ?? '').slice(0, 40)}`);
      // Nor a row's words squeezed to a few letters a line by what stands beside them (OR-12539).
      const squeezed = [...document.querySelectorAll<HTMLElement>('.zx-row .zx-words')].filter(e => {
        const letter = parseFloat(getComputedStyle(e).fontSize), { width } = e.getBoundingClientRect();
        return width > 0 && width < 8 * letter && (e.textContent ?? '').length > 8;
      }).map(e => `squeezed: ${(e.textContent ?? '').slice(0, 40)}`);
      // Every row inside the window (the owner, 29 November: nothing hidden by overflowing the area).
      const outside = [...document.querySelectorAll<HTMLElement>('.zx-row')].filter(e => {
        const r = e.getBoundingClientRect();
        return r.height > 0 && (r.bottom > innerHeight + 1 || r.top < -1);
      }).map(e => `outside the window: ${(e.textContent ?? '').slice(0, 40)}`);
      // One More… a screen at most (OR-2542).
      const mores = [...document.querySelectorAll('.zx-row')].filter(r => /^More…/.test((r.textContent ?? '').trim())).length;
      const canvas = document.querySelector<HTMLElement>('.zx-canvas[data-face]'), at = canvas?.dataset.face?.split(',').map(Number);
      const told = document.querySelector('[data-region="box"]')?.getBoundingClientRect();
      const face = ((): string | undefined => {
        if (!canvas || !at || !told || !box) { return undefined; }
        const r = canvas.getBoundingClientRect(), x = r.left + at[0]! * r.width, y = r.top + at[1]! * r.height;
        if (x >= told.left && x <= told.right && y >= told.top && y <= told.bottom) { return `under the box at ${Math.round(x)},${Math.round(y)}`; }
        const phone = told.width > box.width * 0.8;
        if (phone) { return y < told.top && y > box.top ? 'held' : `off the clear cells at ${Math.round(x)},${Math.round(y)}`; }
        const middle = (box.left + told.left) / 2;
        return Math.abs(x - middle) <= (told.left - box.left) * 0.15 ? 'held' : `off centre: ${Math.round(x)} for ${Math.round(middle)}`;
      })();
      return { ...face ? { face } : {}, template: zx?.dataset.template ?? null, where: document.querySelector('.zx-title')?.textContent ?? '', fallback: !zx || !!document.querySelector('.shell'),
        blank: !zx || (!words && !rows && !zx.getAttribute('aria-busy')), rows,
        overflow: [...wide, ...cut, ...squeezed, ...outside, ...mores > 1 ? [`${mores} More… rows`] : [],
          ...document.documentElement.scrollWidth > innerWidth ? ['the page scrolls sideways'] : []] };
    });
    const out = { at, ...read };
    if (process.env.KYRIE_ZX_SHOTS) {
      await this.page.screenshot({ path: `${process.env.KYRIE_ZX_SHOTS}/${String(this.pages.length).padStart(2, '0')}.png` });
    }
    this.pages.push(out);
    await this.each?.(at);
    return out;
  }
  rows(): Promise<ZxWalkRow[]> { return this.walk.rows(); }
  // A row by its words, taken; else false.
  async take(re: RegExp, tries = 20): Promise<boolean> {
    for (let i = 0; i < tries; i++) {
      const row = (await this.rows()).find(r => re.test(r.text));
      if (row) { await this.walk.take(row.n); await this.page.waitForTimeout(900); return true; }
      await this.page.waitForTimeout(300);
    }
    return false;
  }
  // Out of a talk: by the cross in the console line, or its row where there is nothing else to say.
  async leaves(): Promise<boolean> { return await this.walk.away() || this.take(ZxHour.leave); }
  // Out of whatever is open (a trade, then the talk it was opened from) to the place, a page at a time by Escape, as
  // the × is: neither has a row for it (DR-540).
  private async out(): Promise<void> {
    for (let i = 0; i < 4 && !await this.page.locator('.zx [data-action="person"]').count(); i++) {
      await this.page.keyboard.press('Escape');
      await this.page.waitForTimeout(900);
    }
  }
  // A row by its words, turning the pages of the list (More…) until it is found or the list comes round to a page
  // already read (OR-8748: eight turns had never come round Levan's counter, thirteen pages, from the third, where a
  // ware is bought, to the first, where the company's things are sold: sold false at every size).
  async find(re: RegExp): Promise<boolean> {
    const read = new Set<string>();
    for (let i = 0; i < 40; i++) {
      if (await this.take(re, 5)) { return true; }
      const page = (await this.rows()).map(r => r.text).join('|');
      if (read.has(page)) { return false; }
      read.add(page);
      // The rest of a place is folded under a row of its own (People and time ›), as a list's is under More….
      if (!await this.take(/^More…|^Something else…|^Back to the first|›$/)) { return false; }
    }
    return false;
  }
  // Options, the title, how a new game begins, and a life made step by step (each card the first, a held one read
  // then taken), its last page, and setting out.
  async begin() {
    const p = this.page;
    await p.waitForSelector('.zx [data-row="begin"]', { timeout: 120000 });
    await this.look('the title');
    await this.take(/^Options/);
    await this.look('Options');
    await p.keyboard.press('Escape');
    await p.waitForSelector('.zx [data-row="begin"]');
    await this.take(/^New Game/);
    await this.look('how a new game begins');
    // The life made in a known country (the reference town of s0), so that the walk meets the same town, the same
    // store and the same first fight each time: the address names the world, as a tester's does.
    await p.goto(`${p.url().split('?')[0]!}?render=spectrum&opening&origin=kin&world=${ZxHour.world}`);
    for (let i = 0; i < 14; i++) {
      await p.waitForSelector('.zx .zx-row', { timeout: 120000 });
      if (await p.locator('.zx-row[data-row="set-out"]').count()) { await this.look('the life made'); break; }
      await this.look(`making a life, step ${i + 1}`);
      const held = await p.locator('.zx-row[data-n="1"][data-press="hold"]').count();
      if (held && this.touch) { await this.hold(1); } else {
        await this.walk.take(1);
        if (held) { await p.waitForTimeout(300); await this.walk.take(1); }
      }
      await p.waitForTimeout(800);
    }
    await this.take(/^Set out/);
  }
  // The fight's three regions (ZxField) held still while it goes on: their boxes the first fight page's on every page
  // after it (the log grown), and the same before and after each row is lit (the foe it aims at lit); what moved, in
  // moved. On a phone the page of a fight that is over stands otherwise, its telling in the room its rows no longer
  // need (OR-14282), and so is held to its own boxes as its rows are lit. That it is over is the engine's word, never
  // read from how the page is drawn; at a desk it moves no box either.
  readonly moved: string[] = [];
  // Whether the fight was over on each page of it read.
  readonly ended: boolean[] = [];
  private regions?: string;
  static readonly field = '[data-region="foes"], [data-region="actions"], [data-region="log"]';
  private over(): Promise<boolean> {
    return this.page.evaluate(() => !!(window as unknown as { kyrieMono: { inspect(): {
      combat?: { outcome?: string } } } }).kyrieMono.inspect().combat?.outcome);
  }
  async held(at: string) {
    const over = await this.over();
    this.ended.push(over);
    const boxes = await this.page.locator(ZxHour.field).evaluateAll(els => els.map(e => {
      const r = e.getBoundingClientRect();
      return `${e.getAttribute('data-region')} ${[r.x, r.y, r.width, r.height].map(Math.round).join(',')}`;
    }).join('|'));
    if (boxes.split('|').length !== 3) { this.moved.push(`${at}: ${boxes || 'no regions'}`); }
    if (!over || !await this.page.locator('.zx.phone').count()) {
      this.regions ??= boxes;
      if (boxes !== this.regions) { this.moved.push(`${at}: ${this.regions} -> ${boxes}`); }
    }
    this.moved.push(...(await this.walk.steady('.zx-row', ZxHour.field)).map(r => `${at}, ${r} lit`));
  }
  // A held row taken by a finger as a player takes it: pressed and held past the engine's hold, then let go.
  async hold(n: number) {
    const box = await this.page.locator(`.zx-row[data-n="${n}"]`).first().boundingBox();
    if (!box) { return; }
    await this.page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await this.page.mouse.down();
    await this.page.waitForTimeout(900);
    await this.page.mouse.up();
  }
  async opening() { await this.walk.opening(async i => { await this.look(`the opening, page ${i + 1}`); }); }
  // The town: talk to whoever is at the first scene and leave; the store, its keeper talked to, a trade: the cheapest
  // ware bought, a thing sold, Back, the leave; the character's page and back.
  // The life made begins where its origin does (its first scene, read); and a life made at creation meets on its way in
  // what is drawn by who it is, in a country of
  // its own (OR-8748: set out on the road, the hour met the robbers' fight at the town's edge, a store of another
  // name, or none). The town is walked in a life set out as a spec scripts it (MonoBrowser.scripted): s0's reference
  // life, come for herbs to Streamhold's landing, whose store is Levan's and whose deep is under the fallen stones (the
  // hour had walked a life come for kin, set down on the road into Riverkeep, a hex from the deep, which its gold never
  // leads to: its 32 steps wandered the town and met no fight, OR-8748).
  async town(): Promise<{ bought: boolean; sold: boolean }> {
    await this.look('the first scene');
    await this.page.evaluate(`window.kyrieMono.begin(${JSON.stringify(ZxHour.life)})`);
    await this.page.waitForFunction('window.kyrieMono.inspect().mode === "explore"', null, { timeout: 180000 });
    await this.page.waitForSelector('.zx:not([aria-busy]) .zx-row', { timeout: 60000 });
    await this.look('the town');
    // The reference life begins in a village (DR-510): somebody on its green asked to come along, and its trader at the
    // gate, a way the green's own rows name.
    if (await this.take(/^(Talk to|Ask) [A-Z]/)) { await this.look('a talk'); await this.leaves(); }
    await this.look('the scene again');
    await this.find(/^To the gate/);
    await this.look('the store');
    // Its keeper, before whoever else is in it for hire.
    await this.find(/^Talk to Levan/);
    await this.look('the keeper talked to');
    await this.find(/^Trade$/);
    await this.look('the trade');
    // A ware by its act's own words, as every client says it ("A torch", "A candle — 1 coin": TradeQuestion.ware); the
    // bare names had matched none of Levan's rows (OR-8748: bought false at every size).
    // A trade opens on the side of the deal there is (OR-9745), so the wares may be a turn away, by Buy….
    const ware = /^(?:an? |a stick of )?(?:torch|candle|chalk)\b/i;
    const bought = await this.find(ware) || (await this.find(/^Buy…$/) && await this.find(ware));
    await this.look('a ware bought');
    // Selling the other side of the trade (buying first, each side a list: TradeQuestion, OR-8628), turned to by Sell….
    const sell = /^Sell a (torch|candle|ten-foot pole)/;
    const sold = await this.find(sell) || (await this.find(/^Sell…$/) && await this.find(sell));
    await this.look('a thing sold');
    await this.out();
    // Yourself, the mark of the console's line.
    await Rail.click(this.page, '.zx [data-action="person"]', this.touch);
    await this.look('yourself');
    await this.take(/^Your character/);
    await this.look('the character');
    // Back is on the book's last page where its acts fill the first (More…).
    await this.find(/^Back to the scene/);
    return { bought, sold };
  }
  // The tally-board (doc/design/direction-2026-11-29-anchors.md (archived: docs-prune-2026-12-28)): from the store to
  // the house where whoever keeps the
  // board stands, its keeper asked what work there is, about the Company, and what work there is again.
  async board(): Promise<boolean> {
    // Out of whatever the town's walk left open (the character's own list) to the scene.
    for (let i = 0; i < 4 && !(await this.rows()).some(r => /^To /.test(r.text)); i++) {
      if (!await this.take(/^Back/, 2)) { await this.take(/^More/, 2); }
    }
    if (!await this.find(/^To [A-Z][\w-]*'s house$/)) {
      await this.find(/^To the (landing|market|green|square|quay)/);
      // Out of whatever the town's walk left open (the character's own list) to the scene.
    for (let i = 0; i < 4 && !(await this.rows()).some(r => /^To /.test(r.text)); i++) {
      if (!await this.take(/^Back/, 2)) { await this.take(/^More/, 2); }
    }
    if (!await this.find(/^To [A-Z][\w-]*'s house$/)) { await this.look('the board\'s house not found'); return false; }
    }
    await this.look('the board\'s house');
    // The keeper turned to, asked what the matter is (work is asked after once it is said: OR-423), what they ask
    // unasked answered (it holds the talk until it is), then work.
    await this.find(/^(Talk to|Ask) [A-Z][\w-]*$/);
    await this.find(/how things are/);
    await this.take(/^Say you are going up/, 3);
    const asked = await this.find(/what work there is/);
    await this.look('the board\'s first job');
    if (await this.find(/^Ask .* about (the )?(Company|Lantern|Ropewardens|Chalk|Stair)/)) { await this.look('the Company'); }
    await this.leaves();
    return asked;
  }
  // The stair, then down to the first fight, fought through by its first blow at its first foe.
  async fight(): Promise<number> {
    await this.walk.toTheStair(async i => { await this.look(`toward the stair, ${i + 1}`); });
    let rounds = 0;
    for (let i = 0; i < 40; i++) {
      // A page with no row to take (a life ended, a page left to the painted page) is read as it stands, and the walk
      // ends there: the census says what it was.
      if (!await this.page.waitForSelector('.zx:not([aria-busy]) .zx-row', { timeout: 60000 }).catch(() => undefined)) {
        await this.look(`no row to take, after ${rounds} rounds`);
        return rounds;
      }
      const t = await this.walk.template(), rows = await this.rows();
      if (t === 'fight') { rounds++; await this.look(`the fight, ${rounds}`); await this.held(`the fight, ${rounds}`); }
      else if (rounds) { await this.look('after the fight'); return rounds; }
      const pick = ZxWalk.below(rows, t === 'fight');
      await this.walk.take(pick.n);
      // The act just done, offered again, is held to be done again (Frame.repeat): Enter again, or a hold.
      if (await this.page.locator(`.zx-row[data-n="${pick.n}"].armed`).count()) { await this.walk.take(pick.n); }
      await this.page.waitForTimeout(900);
    }
    return rounds;
  }
}

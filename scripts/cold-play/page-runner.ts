/// <reference lib="dom" />
// A cold play on the deployed page (OB-05, S3-1): the game at a URL (GitHub Pages) played in one headless Chromium as
// a player plays it, by the page's own controls (MonoDriver: what a click or a key does there), and each turn written
// as one JSON line in the shape the blind player's helpers read (scripts/cold-play/show.py): what the page shows,
// word for word, the rows it leads with and the rest, by their ids. Moves come one per line on stdin, as
// scripts/cold-play.sh feeds `bin/kyrie run`: {"act":"<id>"} (in a fight, "fight:auto" lets the company fight its
// turn), {"follow":"<aim>"}, {"look":true}.
//   bun scripts/cold-play/page-runner.ts <url> [query] [--creation [seed]] [--origin <id>] [--opening <id>]
//     e.g. https://jweissman.github.io/kyrie/mono.html ?world=iscoed
// --creation: the life made through the creation page's own rows, each drawn by the seed (the query's world, else
// "cold"), not "A new life, at once"; --origin <id>: so made, beginning in that reason (the page's ?origin=);
// --opening <id>: begun in that stock opening (the page's ?stock=: the undercroft, OR-2320), however the life is made.
import { chromium, type Page } from 'playwright-core';
import { createInterface } from 'node:readline';
import { MonoDriver, type ChoiceShape, type MonoInspection } from '../../test/support/mono-driver';
import { SetOut } from '../../test/support/set-out';

interface Row { id: string; label: string; aspects?: string[] }
// What the page draws to press: its menu's rows, the mark in its corner where there is one, and whether it is a fight's
// threshold, asked before anything of the fight is.
interface Shown { rows: Row[]; away?: Row; threshold: boolean; ended?: readonly Row[] }
type Offered = Pick<MonoInspection, 'choices' | 'glance' | 'asked' | 'elsewhere'>;
export class PageRunner {
  turn = 0;
  // Each row last offered by its words, which the next turn says were pressed.
  private offered = new Map<string, string>();
  // seed: what the life was made by, where it was made through the creation page; a life begun after it is made so too.
  constructor(readonly page: Page, readonly d: MonoDriver, private readonly seed = 'again') {}
  // What the page shows now: its words as drawn, the four it leads with and the rest.
  async said(): Promise<Record<string, unknown>> {
    await this.d.settle().catch(PageRunner.none);
    await this.playedOut();
    const s = await this.d.inspect();
    const text: string = await this.page.evaluate(() =>
      (document.querySelector<HTMLElement>('.stage') ?? document.body).innerText);
    const lines = PageRunner.lines(text);
    const offer = PageRunner.offer(s, await this.shown());
    this.offered = new Map([...offer.rest, ...offer.primary].map(r => [r.id, r.label]));
    return { turn: this.turn, moment: s.mode, at: s.place?.name ?? s.place?.id, scene: { lines },
      offer,
      ...s.combat ? { fight: { yours: s.combat.ours, foes: s.combat.foes, outcome: s.combat.outcome } } : {},
      ...PageRunner.you(s), ...PageRunner.asks(s, this.offered),
      // The aims as the page's journal draws them (GR-24: "aims: []" on every turn had been the driver's).
      aims: (s.aims ?? []).map(a => ({ id: a.id, text: a.text, ...a.followed ? { followed: true } : {} })),
      ...s.error ? { error: s.error } : {} };
  }
  // The company and what each has left: in a fight what the fight has, for the world's own count stands to the end as
  // it was before the first blow ("Thurstan 6 HP" beside the page's own "near death", and a judge had failed the game
  // for it: OR-14269); of one that says nothing of them, nothing.
  static you(s: Pick<MonoInspection, 'party' | 'combat'> | undefined): { you?: string } {
    const them = s?.combat && !s.combat.outcome ? s.combat.allies : s?.party;
    return them ? { you: them.map(m => `${m.name} ${Math.max(0, m.hp)} HP`).join(', ') } : {};
  }
  // The row pressed once that asks before it is done (Grave), by its words: nothing is done until it is pressed again,
  // and that is the player's to do, who had been told only of what it broke (OR-14269).
  static asks(s: Pick<MonoInspection, 'armed'> | undefined, offered: ReadonlyMap<string, string>): { asks?: string } {
    return s?.armed ? { asks: offered.get(s.armed) ?? s.armed } : {};
  }
  // A fight told at its own pace is waited for: read while its rounds were still being shown, its one row was Pause
  // combat, and when the player pressed that the fight was over and the page had no such row (OR-14178).
  private async playedOut(): Promise<void> {
    for (let n = 0; n < 60 && PageRunner.showing(await this.drawn()); n++) { await this.page.waitForTimeout(250); }
  }
  static showing(rows: readonly Row[]): boolean { return rows.length > 0 && rows.every(r => r.id === PageRunner.hold); }
  // The row that pauses a fight (FightPace.hold: test/small/cold-page-lines holds them one; imported, it would want the
  // game booted in the runner, which plays the page and no more).
  static readonly hold = 'hold_time';
  // The page's words as lines, a line repeated at once said once: never every repeat on the page, which had taken a
  // second foe's gauge (the same bar as the first's) and its "down" from what the blind player read (cold round D1's
  // third zombie "with no gauge").
  static lines(text: string): string[] {
    return text.split('\n').map(l => l.trim()).filter((l, i, all) => l && l !== all[i - 1]).slice(0, 100);
  }
  // What a blind player is told may be done: every way the page has, and none that it has not (OR-14107).
  // primary: what the page draws in its menu, by the drawn row's own id and words: a find led with is drawn as its own
  // act ("Listen at it"), not as its look, and the look had been offered to the player in its place, a row not on the
  // page, so that every touch of it timed out (OR-1850: rounds A1 and B2). rest: what is a page or a lens away, and the
  // mark in the corner that leaves what the page shows, which is no row (a player had pressed four rows to get out of a
  // talk, and taken a road they did not mean to).
  // Over a life that is ended, the ending's own rows and nothing else: two shut doors of the room somebody had died in
  // were all a blind player was given, with "Begin again in this country" on the page before them (1 January).
  static offer(s: Offered, { rows, away, threshold, ended }: Shown): { primary: Row[]; rest: Row[] } {
    if (ended?.length) { return { primary: [...ended], rest: [] }; }
    const { choices } = s, led = new Set((s.glance?.acts ?? []).map(a => a.choice));
    const primary = rows.length ? rows
      : (led.size ? choices.filter(c => led.has(c.id)) : choices.slice(0, 4)).map(PageRunner.row);
    // At a fight's threshold there is nothing behind its rows until it is engaged.
    const rest = threshold && rows.length ? [] : PageRunner.rest(PageRunner.held(s), primary, s.asked);
    return { primary, rest: [...rest, ...away ? [away] : []] };
  }
  // What the page has a way to: at a place, what the question's other pages hold and what is behind them, in the page's
  // own words; and the map's journeys, the ways out and whoever is there to talk with. A wand in a rotted pack had been
  // told as a look at the wand, which no page has (OR-14107, OR-14061).
  private static held({ choices, asked, elsewhere }: Offered): ChoiceShape[] {
    if (!elsewhere) { return choices; }
    const held = new Set([...elsewhere, ...asked ?? []].map(c => c.id));
    return [...elsewhere, ...choices.filter(c => !held.has(c.id)
      && /^(travel|exit|follow|place|view):|#talk$/.test(c.id))];
  }
  // A find led with by its sole act has no second, undrawn look to offer among the rest.
  static rest(choices: ChoiceShape[], primary: Row[], asked: ChoiceShape[] = []): Row[] {
    const shown = new Set(primary.map(p => p.id));
    for (const c of asked) { if (c.drawnAs && shown.has(c.drawnAs)) { shown.add(c.id); } }
    return choices.filter(c => !shown.has(c.id)).map(PageRunner.row);
  }
  private static row(c: ChoiceShape): Row {
    return { id: c.id, label: c.label, ...c.disabled ? { aspects: [`shut: ${c.disabled}`] } : {} };
  }
  private async shown(): Promise<Shown> {
    return { rows: await this.drawn(), away: await this.away(), ended: await this.ended(),
      threshold: !!await this.page.locator('.fight.threshold').count() };
  }
  private static readonly ending = '.ending-menu [data-action]';
  private async ended(): Promise<Row[]> {
    return PageRunner.named(await this.page.locator(PageRunner.ending).evaluateAll(ns => ns.map(n => ({
      id: n.getAttribute('data-action')!, aria: '', label: (n as HTMLElement).innerText.trim() }))));
  }
  // The rows the page's menu draws and shows, whatever each does: in a fight the hand's own too (the blow, the moves
  // named, the way out beside it, Engage and each kind of move turned to; OR-1971, OR-14104), and those that turn its
  // pages (More ways…, Something else…, a talk's trade). They had been said among the rest, so that what was behind
  // them was listed flat beside the four, and the page's own fold was never met (OR-14220).
  private async drawn(): Promise<Row[]> {
    return PageRunner.named(await this.page.locator('.intentions [data-choice]').evaluateAll(ns => ns
      .filter(n => (n as HTMLElement).checkVisibility())
      .map(n => ({ id: n.getAttribute('data-choice')!, aria: n.getAttribute('aria-label') ?? '',
        label: (n.querySelector('.row-label')?.textContent ?? (n as HTMLElement).innerText).trim() }))));
  }
  // Each choice once, in the words the page draws it with: whom to strike is a row, and the ring over their card before
  // it, which has no words of its own ("Pike 1, a stout one" had been given to the player as a blank: OR-14178).
  static named(drawn: readonly { id: string; label: string; aria: string }[]): Row[] {
    return [...new Set(drawn.map(r => r.id))].map(id => {
      const all = drawn.filter(r => r.id === id);
      return { id, label: all.find(r => r.label)?.label ?? all.find(r => r.aria)?.aria ?? '' };
    });
  }
  // The mark in the corner that leaves a talk, a trade or a page turned to (PageAway), said as what it does.
  private static readonly corner = '[data-control="page-away"]';
  private async away(): Promise<Row | undefined> {
    const mark = this.page.locator(PageRunner.corner).first();
    if (!await mark.count()) { return undefined; }
    const [id, label] = await mark.evaluate(e => [e.getAttribute('data-action')!, e.getAttribute('aria-label')!]);
    return { id: id!, label: `${label!} (the × in the corner, or Escape)` };
  }
  // A driver that leaves a row asking: this player reads what it asks.
  static driver(page: Page): MonoDriver { return new MonoDriver(page, false, true); }
  private static none(): void { /* the page still busy: what it shows is said as it stands */ }
  async move(line: string): Promise<Record<string, unknown>> {
    const m = JSON.parse(line) as { act?: string; look?: boolean; follow?: string; key?: string };
    // A key pressed, as the page says one is a way (Escape, back).
    if (m.key) { await this.d.key(m.key); this.turn++; return this.said(); }
    // An aim followed is its row on the page (follow:<aim>), taken as any row is.
    const act = m.follow ? `follow:${m.follow}` : m.act, did = this.offered.get(act ?? '');
    // How it was done (MonoDriver.act): by the page's controls, the map's, or, where the driver found no control a
    // player has, the page's automation, said so that the gap is counted (GR-24).
    let by: string | undefined;
    try {
      if (PageRunner.leaves(act, await this.away())) { await this.d.click(PageRunner.corner); }
      else if ((await this.ended()).some(r => r.id === act)) { await this.begunAgain(act!); }
      else if (act) { await this.refuse(act); by = act === 'fight:auto' ? void await this.d.key('t') : await this.d.act(act); }
    } catch (e) { return { turn: this.turn, error: String(e).split('\n')[0]!.slice(0, 600) }; }
    this.turn++;
    return { ...await this.said(), ...did ? { did } : {}, ...by && by !== 'page' ? { by } : {} };
  }
  // Begun again in the same country, or from the title: both come to the creation page, where the next life is made.
  private async begunAgain(act: string): Promise<void> {
    const { page } = this;
    await this.d.click(`.ending-menu [data-action="${act}"]`);
    await page.waitForSelector('[data-mode="create"], [data-action="begin"]', { timeout: 180000 });
    if (await page.$('[data-action="begin"]')) { await page.click('[data-action="begin"]'); }
    await PageRunner.create(page, `${this.seed}:${this.turn}`);
    await PageRunner.lives(page);
  }
  // Whether what is asked for is the mark in the corner, where the page has one. Looked at again, a page with none had
  // been pressed there all the same, nothing asked for being the same as nothing drawn (the plays of batch 58).
  static leaves(act: string | undefined, away: Row | undefined): boolean { return !!away && act === away.id; }
  // At a fight's threshold only its own rows can be pressed: a move asked for there had engaged the fight, unasked.
  private async refuse(act: string): Promise<void> {
    const shown = await this.shown(), rows = shown.rows.map(r => r.id);
    if (shown.threshold && rows.length && !rows.includes(act)) { throw new Error(`No row ${act} on the page: ${rows.join(' | ')}`); }
  }
  // One turn written, with what the page threw since the last.
  private static out(o: Record<string, unknown>, errors: string[]): void {
    process.stdout.write(`${JSON.stringify({ ...o, ...errors.length ? { pageErrors: errors.splice(0) } : {} })}\n`);
  }
  // A life made through the creation page, as a player makes it (OR-1972: "A new life, at once" always begins the one
  // reason, the brothers' errand, so a life begun otherwise was never played cold): Create a character, then at each
  // step one of the page's own rows, drawn by the seed (a step of many, its last row once a press leaves the page
  // where it was), and at the last, setting out.
  static async create(page: Page, seed: string): Promise<string[]> {
    const draw = PageRunner.draw(seed), chose: string[] = [];
    if (await page.$('[data-action="build"]')) { await page.click('[data-action="build"]'); }
    for (let i = 0; i < PageRunner.steps; i++) {
      await page.waitForSelector('[data-mode="create"] [data-option]', { timeout: 180000 });
      const at = await page.getAttribute('[data-mode="create"]', 'data-page') ?? '';
      // Setting out is held long (OR-2228); a press arms it and a second takes it, as for one who cannot hold.
      if (at === 'go') {
        chose.push('go:set-out'); await page.click('[data-option="set-out"]'); await page.click('[data-option="set-out"]');
        return chose;
      }
      const rows = await page.locator('[data-mode="create"] [data-option]:not(:disabled)').evaluateAll(ns => ns
        .filter(n => (n as HTMLElement).checkVisibility()).map(n => n.getAttribute('data-option')!));
      if (!rows.length) { break; }
      const pick = rows[Math.floor(PageRunner.next(draw) * rows.length)]!;
      chose.push(`${at}:${pick}`);
      const row = `[data-mode="create"] [data-option="${pick}"]`;
      // The page may be drawn again under the press, when the machine is busy: the step is then read again.
      if (!await page.click(row).then(() => true, () => false)) { chose.pop(); continue; }
      // A choice that is held is read of at the first press and taken at the second; a step of many keeps its page at
      // both, and its last row goes on.
      if (await PageRunner.left(page, at)) { continue; }
      if (await page.$(row)) { await page.click(row).catch(() => undefined); }
      if (!await PageRunner.left(page, at)) {
        await page.click(`[data-mode="create"] [data-option="${rows.at(-1)!}"]`);
        await PageRunner.left(page, at);
      }
    }
    throw new Error(`creation did not set out: ${chose.join(' ')}`);
  }
  static readonly steps = 40;
  // Whether the page has gone on from a step (its data-page changed, or play begun), within a few seconds.
  private static async left(page: Page, at: string): Promise<boolean> {
    return page.waitForFunction(was => {
      const c = document.querySelector('[data-mode="create"]');
      return !c || c.getAttribute('data-page') !== was;
    }, at, { timeout: 4000 }).then(() => true, () => false);
  }
  // A draw in [0, 1) by a seed (mulberry32 of its hash), so that one seed makes one life again: its state, then each
  // draw from it.
  static draw(seed: string): { a: number } {
    return { a: [...seed].reduce((h, ch) => Math.imul(h ^ ch.charCodeAt(0), 2654435761) >>> 0, 7) };
  }
  static next(state: { a: number }): number {
    state.a = (state.a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(state.a ^ (state.a >>> 15), 1 | state.a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  // The address and what the runner is asked to begin by: --creation [seed], --origin <id> (see the head).
  static args(argv: string[]): { url: string; query: string; creation?: string } {
    const origin = argv.indexOf('--origin'), made = argv.indexOf('--creation'), opening = argv.indexOf('--opening');
    const named = origin >= 0 ? argv[origin + 1] : undefined, stock = opening >= 0 ? argv[opening + 1] : undefined;
    const seeded = made >= 0 && !!argv[made + 1] && !argv[made + 1]!.startsWith('-');
    const taken = new Set([...origin >= 0 ? [origin, origin + 1] : [], ...opening >= 0 ? [opening, opening + 1] : [],
      ...made >= 0 ? [made] : [], ...seeded ? [made + 1] : []]);
    const [url = '', given = ''] = argv.filter((_, i) => !taken.has(i));
    // What the address is asked besides: the reason (?origin=) and the opening (?stock=, OR-2311's factor).
    const asked = [...named ? [`origin=${encodeURIComponent(named)}`] : [], ...stock ? [`stock=${encodeURIComponent(stock)}`] : []];
    const query = asked.length ? `${given || '?'}${given.length > 1 ? '&' : ''}${asked.join('&')}` : given;
    const seed = seeded ? argv[made + 1]! : new URLSearchParams(given).get('world') ?? 'cold';
    return { url, query, ...made >= 0 || named ? { creation: seed } : {} };
  }

  // Attached, not visible: on the deployed page of 29 November (4266b4fb) the play's root is never seen as visible
  // to Playwright though the scene is drawn, so waiting to see it timed out on every life (cold round D2's start).
  private static async lives(page: Page): Promise<void> {
    await page.waitForSelector('[data-mode="explore"], [data-mode="prologue"]',
      { timeout: 180000, state: 'attached' });
  }
  static async main(url: string, query: string, creation?: string): Promise<void> {
    const path = process.env.KYRIE_CHROMIUM;
    const browser = await chromium.launch(path ? { executablePath: path } : {});
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    // A control not found is said in seconds, not half a minute, so the driver's other ways are tried (GR-24).
    page.setDefaultTimeout(8000);
    const errors: string[] = [];
    page.on('pageerror', e => errors.push(e.message));
    // The painted page, which this runner reads (the Spectrum is the default since 29 November: OR-2559).
    const painted = /[?&]render=/.test(query) ? query : `${query || '?'}${query.length > 1 ? '&' : ''}render=painted`;
    await page.goto(`${url}${painted}`);
    // A new visit opens on the title: New Game first, as a player begins (the title's own first row, OR-1683); then a
    // new life at once, the stock opening, or, asked (--creation, --origin), a life made through creation's rows.
    // A life made in a country the address names waits for that country's creation page: New Game pressed on the
    // title as it comes up draws a country of its own (three lives asked of ?world=s0 had begun in three others).
    const named = creation !== undefined && new URLSearchParams(query).has('world');
    await page.waitForSelector(named ? '[data-mode="create"]' : '[data-mode="create"], [data-action="begin"]',
      { timeout: 180000 });
    if (await page.$('[data-action="begin"]')) {
      await page.click('[data-action="begin"]');
      await page.waitForSelector('[data-action="set-out-now"], [data-mode="create"]', { timeout: 180000 });
    }
    const made = creation === undefined ? undefined : await PageRunner.create(page, creation);
    if (made) { /* made through creation, row by row */ } else if (await page.$('[data-action="set-out-now"]')) {
      await page.click('[data-action="set-out-now"]');
    } else { await SetOut.now(page); }
    await PageRunner.lives(page);
    const r = new PageRunner(page, PageRunner.driver(page), creation);
    PageRunner.out({ ...await r.said(), ...made ? { made } : {} }, errors);
    for await (const line of createInterface({ input: process.stdin })) {
      if (line.trim()) { PageRunner.out(await r.move(line), errors); }
    }
    await browser.close();
  }
}
if (import.meta.main) {
  const a = PageRunner.args(process.argv.slice(2));
  // The Spectrum, the default client, asked for by its address (?client=spec): read from its title (spectrum-runner).
  const { SpectrumRunner } = await import('./spectrum-runner');
  if (SpectrumRunner.asked(a.query)) { await SpectrumRunner.run(a.url, a.query); } else {
    await PageRunner.main(a.url, a.query, a.creation);
  }
}

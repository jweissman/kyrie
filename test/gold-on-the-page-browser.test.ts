/// <reference lib="dom" />
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';
import { GoldRounds } from './support/gold-rounds';
import { MonoDriver, type MonoInspection } from './support/mono-driver';

// The owner's kind of life on the deployed page (OR-8094; the owner, 9 December: "there were golden paths that seemed
// to lead in circles or else just peter out"): a fresh life begun by Set out now, as the deployed page begins one (no
// world asked for), and the gold followed from the first scene by a player's controls alone, the one gold row among the
// four (li[data-continues]) pressed each turn. The headless census (test/gold-rounds) walks the engine's leads; this
// walks what the page draws of them. Read as GoldRounds reads a walk: never back and forth between the same two places
// more than twice running with the story unmoved (here, by what the page shows of it: the aims as the journal draws
// them, and who goes along), and never a page that leads nothing without saying why (a frontier the glance says, as the
// engine's question holds it: kyrieMono.inspect's glance.frontier). A fight met on the way is fought by the page's own
// fight; a conversation the gold opens is taken leave of when it leads nothing more within it (OR-9501 is that row's).
// The cheapest failing route this finds becomes a headless pin.
class GoldOnThePage {
  static readonly moves = 60;
  // What the page shows of the story's state: the aims, their words and which is followed; and who goes with the
  // company, as the engine's own mark counts somebody hired (LedAgain): led up from the gatehouse to fetch Thia, and
  // down the same rooms with her, is no round (31 December).
  static mark(s: MonoInspection): string {
    return JSON.stringify([(s.aims ?? []).map(a => [a.id, a.text, !!a.followed]), (s.party ?? []).map(m => m.name)]);
  }
  // The opening read on to the life's first place, whoever is met on the road left to it (the last answer): its pages
  // lead nothing, and the gold is followed from the first scene (a life begins on the road into its town, OR-10895).
  static async opened(d: MonoDriver): Promise<void> {
    for (let n = 0; n < 20 && (await d.inspect()).mode === 'prologue'; n++) {
      const answers = await d.page.locator('[data-action="answer"]').count();
      await d.page.waitForTimeout(500);
      await d.page.keyboard.press(answers ? String(answers) : 'Enter');
      await d.settle();
    }
  }
  // The gold row's choice, where one is drawn and visible. Where the engine's glance leads (its act that continues the
  // aim), the page is given a moment to draw it: a page that settled and drew no gold row at once had been read as a
  // stop (the branch lanes of 17 December, after Morrow's check: OR-9648).
  // In a conversation it is the reply drawn in the aim's gold, or the row that turns to it: the talk had been left with
  // the gold unsaid in it, and turned to again, thirty-seven times running (the shrine's priest, 28 December).
  static readonly row = 'li[data-continues] [data-choice], .talk li.aimed [data-choice]';
  static readonly further = '.talk [data-action="more-talk"]:has(.row-mark[style*="--tone-gold"])';
  static async gold(d: MonoDriver, s: MonoInspection): Promise<string | undefined> {
    const row = d.page.locator(this.row).and(d.page.locator(':visible')).first();
    if (s.glance?.acts.some(a => a.continues)) { await row.waitFor({ timeout: 3000 }).catch(() => undefined); }
    return await row.count() ? await row.getAttribute('data-choice') ?? undefined : undefined;
  }
  // An aim the page offers to be taken up, by its row: a decision of its own, or the way out that takes it up as it is
  // gone by (HeldWay: "Set out to look for your sister", the first row of a life since DR-510).
  static async offered(d: MonoDriver, s: MonoInspection): Promise<string | undefined> {
    const taken = s.glance?.acts.find(a => a.takes)?.choice;
    const row = d.page.locator(`.intentions [data-choice${taken ? `="${taken}"` : '^="follow:"'}] >> visible=true`).first();
    // Waited for as a gold row is: on CI's Safari the first page had not drawn it, and the walk had ended there, at one
    // place, both nights (28 and 29 December).
    if (taken) { await row.waitFor({ timeout: 8000 }).catch(() => undefined); }
    return await row.count() ? await row.getAttribute('data-choice') ?? undefined : undefined;
  }
  // A stop said with what the engine led and what the page drew in its place.
  static async stop(d: MonoDriver, s: MonoInspection, n: number): Promise<string> {
    const led = s.glance?.acts.find(a => a.continues)?.choice;
    return `move ${n} at ${s.place?.id ?? s.mode} (${s.mode}): nothing gold, nothing said; the engine led `
      + `${led ?? 'nothing'}; ${await MonoDriver.missing(d.page, 'li[data-continues]')}`;
  }
}
describe.skipIf(!process.env.KYRIE_BROWSER)('the gold on the deployed page, from a fresh life (OR-8094)', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => {
    site = await mkdtemp(join(tmpdir(), 'kyrie-gold-'));
    await SiteBuild.site(site, {});
    browser = await MonoBrowser.launch();
  }, 300000);
  afterAll(async () => { await browser?.close(); await rm(site, { recursive: true, force: true }); });
  it('never goes round between two places, nor stops without a word', async () => {
    const { page, errors, driver: d } = await MonoBrowser.page(browser, { width: 1280, height: 800 },
      { site, pointer: false, query: '' });
    page.setDefaultTimeout(8000);
    // Set out now from the title, as the deployed page begins a life (New Game, then A new life, at once): the spec had
    // waited three minutes on creation's page, which the title never opens, and pressed a Set out drawn nowhere.
    await page.waitForSelector('[data-action="begin"]', { state: 'visible', timeout: 120000 });
    await page.click('[data-action="begin"]');
    await page.click('[data-action="set-out-now"]');
    await MonoBrowser.entered(page, ['explore', 'prologue'], 180000);
    await GoldOnThePage.opened(d);
    // The life drawn, so that it can be played again without a browser (SetOut.begin; test/support/first-scenes).
    const drawn = await d.inspect();
    console.log(`The life drawn: seed ${drawn.seed}, ${drawn.party?.map(m => m.name).join(', ')}, `
      + `aims ${drawn.aims?.map(a => a.id).join(', ') || 'none'}`);
    const places: string[] = [], marks: number[] = [], seen = new Map<string, number>(), by: string[] = [];
    let stopped: string | undefined;
    for (let n = 0; n < GoldOnThePage.moves; n++) {
      await d.settle();
      let s = await d.inspect();
      // A company fallen is a life's end, and the page's last says so: no stop of the gold's.
      if (await page.locator('[data-mode="fallen"]').count()) { by.push(`${n} fallen`); break; }
      if (s.mode === 'combat') { await d.fight(); continue; }
      let gold = await GoldOnThePage.gold(d, s);
      if (!gold && s.mode === 'talk' && await page.locator(GoldOnThePage.further).count()) {
        await page.click(GoldOnThePage.further); continue;
      }
      if (!gold && (s.mode === 'talk' || s.asking)) { await d.away(); s = await d.inspect(); gold = await GoldOnThePage.gold(d, s); }
      // No aim followed yet, and one offered to take up (a new life's first row): taken up, the gold is that aim's.
      if (!gold && !(s.aims ?? []).some(a => a.followed)) { gold = await GoldOnThePage.offered(d, s); }
      // The aim's way at a risk, which the page says and never gilds: gone by, as the page reads (mediweni's head of
      // the stair, with a hand hired, had been called a stop without a word: the night of 30 December).
      gold ??= s.glance?.risked;
      const mark = GoldOnThePage.mark(s);
      if (!seen.has(mark)) { seen.set(mark, seen.size); }
      places.push(s.place?.id ?? s.mode); marks.push(seen.get(mark)!);
      if (!gold) {
        // Nothing gold: true only where the page says what stands (a frontier), never silent.
        if (!s.glance?.frontier) { stopped = await GoldOnThePage.stop(d, s, n); }
        break;
      }
      const how = await d.act(gold);
      by.push(`${n} ${s.place?.id ?? s.mode}: ${gold} (${how})`);
    }
    console.log(by.join('\n'));
    // Nor pressed again and again where it stands, the aims unmoved: one row, one place, more than thrice running.
    const again = by.filter((_, n) => n >= 3 && [1, 2, 3].every(k => marks[n] === marks[n - k]
      && by[n]!.replace(/^\d+/, '') === by[n - k]!.replace(/^\d+/, '')));
    expect(again).toEqual([]);
    expect({ stopped, rounds: GoldRounds.rounds(places, marks) }).toEqual({ stopped: undefined, rounds: [] });
    // Every press a player's control: none by the page's own automation.
    expect(by.filter(b => b.endsWith('(fallback)'))).toEqual([]);
    expect(places.length).toBeGreaterThan(5);
    expect(errors).toEqual([]);
  }, 900000);
});

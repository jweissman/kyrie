/// <reference lib="dom" />
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Page } from 'playwright-core';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';

// The newest telling shown whole (OR-243, the lead's call): the first blind cold play of the page, at 1280 by 800,
// came into the gate-yard of Gatesend and Nest's words of the weir and the six-day tide, the hook of the weir's life,
// faded out mid-sentence under the rows ("…says the woman at the next door, and"): the told column was held and masked
// whole, and what it cut was the newest. Now a column that holds more than it shows is brought to its end as it comes
// (Scrolled.useEnd), never less tall than its last paragraph: what was told last stands whole, above the rows and
// inside the page, the rows still in view, and what came before it is what is cut, at its head, faded and said
// (data-above). At a desk and on a phone, coming back into the gate-yard by the cold plays' own lines. A life's
// first page, and a place come to for the first time, open at their own first line, the sign at their foot
// (OR-12349). Opt in with KYRIE_BROWSER=1.
// And in either dress (OR-11203, the careful reader's phone and the wanderer's desk of 24 December, in the Spectrum):
// asked for news, Myriil's six lines were laid out under the rows and drawn nowhere, the older lines whole over their
// place; and what came of an act that led to a new place ("You lift the latch. Nobody calls out.") stood under the
// place's own lines, past the foot of the column, on either page. After every press, its answer is whole in view,
// but where the press leads to a place never seen (above).
class Newest {
  static readonly weir = { campaign: 'world', seed: 'iscoed', origin: 'weir',
    party: [{ name: 'Ilse', raceId: 'elf', classId: 'mage', backgroundId: 'scholar' }], opening: 'none' };
  static readonly mill = { campaign: 'world', seed: 'talirawe', opening: 'oubliette',
    party: [{ name: 'Nest', raceId: 'human', classId: 'ranger' }] };
  static async begin(page: Page, life: object = Newest.weir) {
    await page.waitForFunction(() => 'kyrieMono' in window, null, { timeout: 120000 });
    await page.evaluate(`window.kyrieMono.begin(${JSON.stringify(life)})`);
    await page.waitForFunction('window.kyrieMono.inspect().mode === "explore"', null, { timeout: 180000 });
  }
  static async play(page: Page, commands: string[]) {
    for (const command of commands) {
      await page.evaluate(`window.kyrieMono.act(${JSON.stringify(command)}, ${JSON.stringify(command)})`);
      await page.waitForFunction('!window.kyrieMono.inspect().pending', null, { timeout: 60000 });
    }
  }
  // What the last press was answered by, in either dress: its words, and whether each line of it is drawn whole, inside
  // the column that holds it and clear of the sign over what is cut.
  static answer(page: Page) {
    return page.evaluate(() => {
      const col = document.querySelector<HTMLElement>('.focus .told-col, .zx-text');
      const box = col?.getBoundingClientRect(), now = col?.querySelector<HTMLElement>('.happened, .zx-now')
        ?? [...col?.querySelectorAll<HTMLElement>('.zx-line') ?? []].at(-1);
      if (!col || !box || !now) { return undefined; }
      const cut = (side: string, on: string) => col.hasAttribute(on)
        ? parseFloat(col.style.getPropertyValue(side)) || 0 : 0;
      const head = box.top + cut('--cut-head', 'data-above'), foot = box.bottom - cut('--cut-foot', 'data-more');
      const lines = [...now.matches('p') ? [now] : now.querySelectorAll('p')].map(p => ({ words: p.innerText, at: p.getBoundingClientRect() }));
      return { words: lines.map(l => l.words).join(' '), head: col.scrollTop < 1, more: col.hasAttribute('data-more'),
        lost: lines.filter(l => l.at.top < head - 1 || l.at.bottom > foot + 1).map(l => l.words) };
    });
  }
  // The last paragraph told: whether it is whole in view (inside the page, every clipping box about it, above the
  // first row of what can be done), and its words; and whether a column that holds more than it shows says so.
  static read(page: Page) {
    return page.evaluate(() => {
      const col = document.querySelector<HTMLElement>('.focus .told-col');
      const rows = document.querySelector('.focus .do-col [data-act]')?.getBoundingClientRect();
      const clipped = (e: Element, told = true) => {
        const r = e.getBoundingClientRect();
        if (r.top < 0 || r.bottom > innerHeight + 0.5 || (told && rows && r.bottom > rows.top + 0.5)) { return true; }
        for (let p = e.parentElement; p; p = p.parentElement) {
          if (getComputedStyle(p).overflowY !== 'visible') {
            const b = p.getBoundingClientRect();
            if (r.top < b.top - 0.5 || r.bottom > b.bottom + 0.5) { return true; }
          }
        }
        return false;
      };
      const last = [...col?.querySelectorAll('p') ?? []].filter(p => p.offsetParent !== null && p.innerText.trim()).at(-1);
      // Cut as the page reckons a column cut (Scrolled.mark: more than 4 px past what it shows), so that a column a
      // pixel or two over its box, its last line whole (the gate-yard at 390 wide: 185 px in 183), is not read as
      // holding back words it shows.
      const cut = !!col && col.scrollHeight > col.clientHeight + 4;
      const row = document.querySelector('.focus .do-col [data-act]');
      // No line shown in part (OR-10892): each line of words in the column either stands clear of what covers its foot
      // and its head (the sign that it goes on), or is under it whole.
      const half: string[] = [], box = col?.getBoundingClientRect();
      if (col && box) {
        // What covers them stands at the column's own edge, over its padding (a sliver of the next line had shown past
        // it: the contact sheets of 28 December).
        const own = getComputedStyle(col);
        for (const [on, band, side, pad] of [['data-more', '::after', 'bottom', own.paddingBottom],
          ['data-above', '::before', 'top', own.paddingTop]] as const) {
          // At the edge, or the pixel past it that a column begun at a part of a pixel wants (OR-13523).
          const at = getComputedStyle(col, band)[side], past = -parseFloat(at) - parseFloat(pad);
          if (col.hasAttribute(on) && (past < 0 || past > 1)) { half.push(`${band} ${side} ${at}, not -${pad}`); }
        }
        const px = (side: string, on: string) => col.hasAttribute(on)
          ? parseFloat(col.style.getPropertyValue(side)) || 0 : 0;
        const foot = box.bottom - px('--cut-foot', 'data-more'), head = box.top + px('--cut-head', 'data-above');
        const walk = document.createTreeWalker(col, NodeFilter.SHOW_TEXT), range = document.createRange();
        while (walk.nextNode()) {
          range.selectNodeContents(walk.currentNode);
          for (const r of range.getClientRects()) {
            if (r.width && ((r.top < foot - 1 && r.bottom > foot + 1) || (r.top < head - 1 && r.bottom > head + 1))) {
              half.push(`${walk.currentNode.textContent?.slice(0, 40)} ${Math.round(r.top)}-${Math.round(r.bottom)}`);
            }
          }
        }
      }
      // All that is told, or eight lines of it, on a phone: a longer telling is read in its own room, and the painting
      // over it and the rows under it stay (OR-13798).
      // It opens at the start of a paragraph: less the tail of an older one, let go at its head (--told-fit, OR-13765).
      const line = col ? parseFloat(getComputedStyle(col).lineHeight) : 0, fitted = !!col?.style.getPropertyValue('--told-fit');
      const room = !col || innerWidth > 899 || !cut || fitted || col.clientHeight >= 8 * line - 1;
      const top = col && box ? box.top + (parseFloat(col.style.getPropertyValue('--cut-head')) || 0) : 0;
      const tail = !!col && fitted && [...col.querySelectorAll('p')].some(p => {
        const r = p.getBoundingClientRect();
        return r.height > 0 && r.top < top - 2 && r.bottom > top + 2;
      });
      return { half, room: room && !tail, head: !!col && col.scrollTop < 1,
        last: last ? { whole: !clipped(last), words: last.innerText.slice(0, 60) } : undefined,
        row: !!row && !clipped(row, false),
        said: !cut || col.hasAttribute('data-above') || col.hasAttribute('data-more') };
    });
  }
}
const weir = readFileSync('doc/architecture/mission-22/cold/cold-5-lines.txt', 'utf8').split('\n').filter(Boolean)
  .flatMap(line => {
    const m = JSON.parse(line) as { act?: string; follow?: string };
    return m.follow ? [`follow:${m.follow}`] : m.act ? [m.act] : [];
  });
describe.skipIf(!process.env.KYRIE_BROWSER)('the newest telling, whole', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => {
    site = await mkdtemp(join(tmpdir(), 'kyrie-newest-'));
    await SiteBuild.site(site, {});
    browser = await MonoBrowser.launch();
  }, 600000);
  afterAll(async () => { await browser?.close(); await rm(site, { recursive: true, force: true }); });
  for (const [width, height] of [[1280, 800], [390, 844]] as const) {
    it(`at ${width}x${height}: the weir's first page, and the gate-yard come back to`, async () => {
      const { page, errors } = await MonoBrowser.page(browser, { width, height }, { site, query: '?world=iscoed' });
      await Newest.begin(page);
      const first = await Newest.read(page);
      // The gate-yard come back to from the gatehouse, the pawl in hand (the cold plays' twelfth line).
      await Newest.play(page, weir.slice(0, 12));
      const back = await Newest.read(page);
      expect(first.last?.words).toMatch(/Tegwen|Nest|weir|tide/);
      // A life's first page is all of it news, and is read from its own first line (OR-12349).
      expect(first.head).toBe(true);
      expect(back.last?.whole).toBe(true);
      for (const read of [first, back]) {
        expect(read.said).toBe(true);
        expect(read.row).toBe(true);
        expect(read.half).toEqual([]);
        expect(read.room).toBe(true);
      }
      expect(errors).toEqual([]);
    }, 400000);
  }
  // The phone whole, and with the browser's own bars about the page; and a desk.
  for (const [render, width, height] of [['spectrum', 390, 844], ['spectrum', 390, 664], ['spectrum', 1280, 800],
    ['painted', 390, 844], ['painted', 390, 664], ['painted', 1280, 800]] as const) {
    it(`at ${width}x${height} in the ${render} dress: what an act that leads elsewhere came to, and a talk's answers`, async () => {
      const { page, errors } = await MonoBrowser.page(browser, { width, height },
        { site, query: `?render=${render}` });
      await Newest.begin(page, Newest.mill);
      const met: string[] = [], lost: string[] = [];
      let came: Awaited<ReturnType<typeof Newest.answer>>;
      for (const act of ['talk_to(oubliette__wenna)', 'oubliette__wenna_who', 'oubliette__wenna_morrow',
        'take_leave(oubliette__wenna)', 'oubliette__turn_your_back_to_the_draught', 'oubliette__strike_a_match_three_left',
        'oubliette__captain_silence', 'oubliette__captain_no', 'oubliette__swim_the_drain(region__member_party_1)']) {
        await Newest.play(page, [act]);
        const read = await Newest.answer(page);
        met.push(read?.words ?? '');
        // Out by the drain the place is new, and is read from its own first line: on a phone's shorter window the last
        // of what came of it (another aim) is a line under the foot, and the sign there says so (OR-12349).
        if (act.includes('swim_the_drain')) { came = read; } else { lost.push(...read?.lost ?? []); }
      }
      expect(met.at(-1)).toContain('You go under.');
      expect(came?.head).toBe(true);
      expect(!came?.lost.length || came.more).toBe(true);
      expect(lost).toEqual([]);
      expect(errors).toEqual([]);
    }, 400000);
  }
});

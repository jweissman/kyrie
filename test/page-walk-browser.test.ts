/// <reference lib="dom" />
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import type { Page } from 'playwright-core';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { World } from 'kyr-lang';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';
import { Rail } from './support/rail';
import { MonoDriver } from './support/mono-driver';
import { HostedPage } from './support/hosted-page';
import { Tiny } from './support/tiny';
import { Chests } from './support/chests';
import { PageCensus } from './support/page-census';
import { PageRunner } from '../scripts/cold-play/page-runner';
import { SetOut } from './support/set-out';

interface Told {
  offer?: { primary: { id: string }[]; rest: { id: string; label: string }[] }; by?: string; error?: string;
  asks?: string; scene?: { lines: string[] };
}
// The page cold play's driver works the controls a player has (GR-24; cold play 9 had stopped measuring the game at
// T32, its driver pressing rows under a lens or a view it never opened). A short walk in Iscoed as Set out now draws
// it (the drove road), each step by MonoDriver.act, as scripts/cold-play/page-runner.ts plays: the aim taken up by its
// own step's row; the Black Rhyne searched where the page draws Search; a walk about the town, held (the travel rows of
// T8-T9 and T75); and Porthalen left by the map, its own row held. None of it by the page's automation.
// A new life on Iscoed begins under the fall in the old adit (StockOpenings): out of it first, by a player's controls
// as the rest is, a light made, the badger fought (it stands between the company and the prop), the pinch-bar its
// scrapings turn up pushed out to Ivor on the prop's far end (the knot, OR-8801: he holds it down until dealt with,
// and the bar is the dealing no die decides), under the prop, and down to the green, where the drove road's walk
// begins. The adit's own incidents are
// test/features/world/under-the-fall.pin's.
// The drove is asked for by name (?origin=drove): which of Iscoed's three reasons a life made at creation comes for is
// drawn by who it is, and one renamed had come out of the adit on the aunt's weir's green, at Gatesend (OR-12270).
// The prop is lifted from its own drawer, opened by its likeness (pressing the likeness alone had left it down, and
// the drift's mouth beyond it pressed with the drawer open: the driver's fallback).
// In the dark of the fall no way on is open: the compass's mark, where the company has one, is shut (a life begins
// with no compass but one it has: the owner, 28 November), and M brings up no empty lens (OR-211).
const inTheDark = async (page: Page, d: MonoDriver) => {
  expect(await Rail.has(page, '.rail-mark.opens-compass:not([disabled])')).toBe(false);
  await page.keyboard.press('m');
  expect(await page.locator('.glance .lens').count()).toBe(0);
  expect((await d.inspect()).place?.id).toMatch(/adit_fall$/);
};
const outOfTheAdit = async (d: MonoDriver) => {
  for (const words of [/light a (torch|candle)/i, /^To the old gallery/, /^To the old drift$/, /^Attack$/,
    /^(?!Push).*old miner's pinch-bar/, /^Look at the fallen prop$/,
    /^Push the old pinch-bar out under the fallen prop/, /^Up to the old drift/,
    /^To the landing at Porthalen/]) {
    const offered = await d.offered(), row = offered.find(c => words.test(c.label));
    if (!row) { throw new Error(`${String(words)} is not offered: ${offered.map(c => c.label).join(' | ')}`); }
    const how = await d.act(row!.id);
    // Said with the step, so that a step taken by the page's own automation names itself.
    expect([String(words), row!.id, how, how === 'fallback' ? d.fellBack : '']).not
      .toEqual([String(words), row!.id, 'fallback', d.fellBack]);
    // The badger stands between the company and the prop until the bout with it is over (under-the-fall.pin, since
    // OR-461 to OR-464): fought by the page's own fight, as a player fights it.
    if (String(words) === String(/^Attack$/)) { await d.fight(); }
  }
  expect((await d.inspect()).place?.id).toBe('region__s1_green');
};
// The smallest room with a stone box whose three discs are one row of the things lens ("Turn the disc of the…"), turned
// to in its turn (LensFocus.alike), and whose breaking asks before it is done (OR-14269).
const disc = (of: string) => `
  Action turn_${of} "Turn the disc of the ${of}" at stair {
    Requires state(order, sealed). Time 1 minute. On success { Assert turned_${of}(). } Result "The disc of the ${of} turns." . }`;
const stair = `
  Place stair "the foot of the stair" is room.
  Place gallery "the pipe gallery" is room.
  Passage to_gallery "the way" is path between stair and gallery.
  Place walk "the colonnade" is room.
  Passage to_walk "the way" is path between stair and walk.
  Place tank "the cistern" is room.
  Passage to_tank "the way" is path between stair and tank.
  Company party "You" of 1 at stair.
  Person nicol "Nicol Pike" at stair { Role "a warden". Ancestry human. Peaceable. }
  ${['cup', 'reed', 'shell'].map(d => `Relation turned_${d}().`).join(' ')}
  Thing order "the stone box" at stair {
    State sealed "The lid of the box is shut, with three discs on it.".
    State open "The box is broken open.".
  }
  Action listen "Put an ear to the stone box" at stair { Requires state(order, sealed). Time 1 minute. Result "Nothing stirs in it.". }
  Action break_box "Break the stone box open" at stair {
    Grave "It breaks what is inside.".
    Requires state(order, sealed). Time 1 hour.
    On success { Retract state(order, sealed). Assert state(order, open). } Result "The lid gives.".
  }${['cup', 'reed', 'shell'].map(disc).join('')}
  Goal false.`;
describe.skipIf(!process.env.KYRIE_BROWSER)('the page cold play\'s driver', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => {
    site = await mkdtemp(join(tmpdir(), 'kyrie-walk-'));
    await SiteBuild.site(site, {});
    browser = await MonoBrowser.launch();
  }, 300000);
  afterAll(async () => { await browser?.close(); await rm(site, { recursive: true, force: true }); });
  it('opens finds among the four and through More by the drawn rows alone (OR-1850)', async () => {
    const page = await browser.newPage({ hasTouch: true });
    page.setDefaultTimeout(3000);
    const t = await Chests.begin(), pressed: string[] = [];
    // Render the real stage on a fragment. Only the transport is replaced. There is no
    // automation act to fall back on, and only a row in the current question can run.
    const draw = (f: ReturnType<typeof Chests.frame>) =>
      ({ html: PageCensus.html(f), state: PageCensus.app(f).inspect() });
    try {
      await page.exposeFunction('pressRow', async (id: string) => {
        pressed.push(id);
        return draw(await Chests.press(t, id));
      });
      await page.evaluate(first => {
        type Drawn = typeof first;
        const host = window as unknown as { pressRow(id: string): Promise<Drawn>; kyrieMono: { inspect(): unknown } };
        let current = first;
        document.body.innerHTML = first.html;
        host.kyrieMono = { inspect: () => current.state };
        document.addEventListener('click', async event => {
          const id = (event.target as Element).closest<HTMLElement>('[data-choice]')?.dataset.choice;
          if (!id) { return; }
          current.state.pending = true;
          current = await host.pressRow(id);
          document.body.innerHTML = current.html;
        });
      }, draw(Chests.frame(t)));
      const driver = new MonoDriver(page, true), runner = new PageRunner(page, driver);
      const move = async (act: string) => {
        const turn = await runner.move(JSON.stringify({ act }));
        console.log('OR-1850', JSON.stringify({ act, turn }));
        expect(turn.error).toBeUndefined();
        expect(turn.by).toBeUndefined();
        return turn;
      };
      const { primary } = (await runner.said()).offer as { primary: { id: string }[] };
      // A thing's own acts stand among the rows, nothing looked at first (OR-11130), and all three lids among the four,
      // no row of the page's being a way back from it (OR-13457).
      const lid = (wood: string) => `t__${wood}/0:Lift the ${wood} lid`;
      for (const wood of ['pine', 'elm', 'ash']) { expect(primary.map(r => r.id)).toContain(lid(wood)); }
      for (const wood of ['pine', 'elm', 'ash']) {
        await move(lid(wood));
        expect(t.world.one('state', `t__${wood}`)).toBe('t__up');
      }
      expect(pressed).toEqual([lid('pine'), lid('elm'), lid('ash')]);
    } finally { await page.close(); }
  }, 30000);
  // OR-14269, all three: a player was told "No choice" of a disc two rows down, and of the same disc on the page before
  // them; and told only once the box was broken that breaking it breaks what is inside, which the page says first.
  const atTheBox = async () => {
    const t = await Tiny.start(stair, { earned: true }), page = await HostedPage.open(browser, site, t);
    const runner = new PageRunner(page, PageRunner.driver(page));
    await runner.said();
    return { page, move: async (act: string) => await runner.move(JSON.stringify({ act })) as Told,
      turned: () => ['cup', 'reed', 'shell'].filter(d =>
        t.world.holds(World.key({ kind: 'call', name: `t__turned_${d}`, args: [] }))),
      box: () => t.world.one('state', 't__order') };
  };
  const discs = (of: string) => `t__order/0:Turn the disc of the ${of}`;
  it('turns a disc folded in a box a lens away, and one drawn on the page, as a click does', async () => {
    const { page, move, turned } = await atTheBox();
    const folded = await move(discs('reed'));
    expect([folded.error, folded.by, turned()]).toEqual([undefined, undefined, ['reed']]);
    expect(folded.offer!.primary.map(r => r.id)).toContain(discs('cup'));
    const drawn = await move(discs('cup'));
    expect([drawn.error, drawn.by, turned()]).toEqual([undefined, undefined, ['cup', 'reed']]);
    await page.click(`.intentions [data-choice="${discs('shell')}"]`);
    await new MonoDriver(page).settle();
    expect(turned()).toEqual(['cup', 'reed', 'shell']);
    await page.close();
  }, 60000);
  it('breaks the box at the player\'s second press, and says at the first what that breaks', async () => {
    const { page, move, box } = await atTheBox(), breaks = 't__order/0:Break the stone box open';
    const asked = await move(breaks);
    expect([asked.error, asked.asks, box()]).toEqual([undefined, 'Break the stone box open', 't__sealed']);
    expect(asked.scene!.lines.join(' ')).toContain('It breaks what is inside.');
    const done = await move(breaks);
    expect([done.error, done.asks, box()]).toEqual([undefined, undefined, 't__open']);
    await page.close();
  }, 60000);
  it('follows an aim, searches and walks the town, by a player\'s controls', async () => {
    const { page, errors, driver: d } = await MonoBrowser.page(browser, { width: 1280, height: 800 },
      { site, pointer: false, query: '?world=iscoed&origin=drove' });
    page.setDefaultTimeout(8000);
    await page.waitForSelector('[data-mode="create"]', { timeout: 180000 });
    await SetOut.now(page);
    await page.waitForSelector('[data-mode="explore"], [data-mode="prologue"]', { timeout: 180000 });
    await inTheDark(page, d);
    await outOfTheAdit(d);
    const by: string[] = [];
    const act = async (id: string) => { by.push(`${id}: ${await d.act(id)}`); return d.inspect(); };
    // The aims as the page holds them, written down (the driver had written none).
    const first = await d.inspect();
    expect((first.aims ?? []).map(a => a.id)).toContain('drove__held_aim');
    // The aim is taken up by its own step, the one row in its words (one row, one act: OR-466): no row to follow it
    // stands beside it. Pressed, it turns to Owain, the question first of what can be said to him, and asking it
    // follows the drove on to the Black Rhyne.
    const step = page.locator('[data-choice="drove__owain#talk"] >> visible=true').first();
    expect(await step.innerText()).toMatch(/Ask Owain how many head came down/);
    expect(await page.locator('[data-choice="follow:drove__held_aim"]').count()).toBe(0);
    // The talk the four lead with asks its led question in the one press (OR-1451), as Low Water's walk reads it.
    const talk = await act('drove__owain#talk');
    expect(talk.mode).toBe('talk');
    expect(talk.aims?.find(a => a.followed)?.id).toBe('drove__held_rhyne');
    await d.away();
    await act('exit:drove__pens');
    await act('exit:drove__rhyne');
    await act('company/0:Search here');
    expect(await page.locator('.stage').innerText()).toMatch(/four in all/);
    // A walk about the town is held (T8-T9: pressed and let go, it had done nothing).
    expect((await act('travel:drove__customs')).place?.id).toBe('drove__customs');
    // Back out of doors: the country's journeys are set out on from the town's open places (OR-151).
    expect((await act('exit:region__s1_green')).place?.id).toBe('region__s1_green');
    console.log(by.join('\n'));
    expect(by.filter(b => b.endsWith('fallback'))).toEqual([]);
    expect(errors).toEqual([]);
  }, 600000);
  // OR-152, open: the map's menu rows three places of its own list, and a place across the country the engine sets
  // out for is reached only by touching it on the board, which keys cannot. Failing until the map's rows are the
  // engine's journeys (it then passes, and this is made an ordinary case).
  // The map's rows are the engine's journeys, every one reached a page at a time (MapRows, OR-152).
  it('leaves Porthalen by the map to a place across the country, by a player\'s controls (OR-152)', async () => {
    const { page, driver: d } = await MonoBrowser.page(browser, { width: 1280, height: 800 },
      { site, pointer: false, query: '?world=iscoed&origin=drove' });
    page.setDefaultTimeout(8000);
    await page.waitForSelector('[data-mode="create"]', { timeout: 180000 });
    await SetOut.now(page);
    await page.waitForSelector('[data-mode="explore"], [data-mode="prologue"]', { timeout: 180000 });
    await outOfTheAdit(d);
    // A town across the country among the map's rows, a page at a time (More places…): the map draws what the
    // company knows (OR-810), the country's towns among them, after the walks about Porthalen (Gatesend; the notice on
    // the well-post now tells only of the town's own jobs). A way into the next hex is one too, by go(…): not that.
    // On the earned stage (Rail.earn, as every spec that opens the map stands): the map is earned by a map of the land
    // carried (Earned), and a life come up out of the adit carries none, so M had opened nothing and the map's rows
    // were waited on for eight seconds (OR-8924's remainder, read headlessly: with the map open, Gatesend is the tenth
    // of its fourteen rows, its fourth page of three).
    await Rail.earn(page);
    const here = (await d.inspect()).place?.id;
    await d.key('m');
    // Raised over the stage in a country drawn in hexes (ReaderApp.show: outdoors, the view still here), its menu
    // the map's own.
    await page.waitForSelector('.map-menu', { state: 'visible' });
    const town = page.locator(':is([data-action="map-view"], [data-action="map-road"])[data-choice^="travel:"]',
      { hasText: /Gatesend/ }), more = page.locator('[data-action="more-places"]');
    for (let p = 0; p < 12 && !await town.count() && await more.count(); p++) { await more.click(); await d.settle(); }
    const far = await town.first().getAttribute('data-choice');
    expect(far).toMatch(/^travel:/);
    await d.key('Escape');
    const said = await d.act(far!);
    expect(said).not.toBe('fallback');
    expect((await d.inspect()).place?.id).not.toBe(here);
  }, 600000);
  // A player had pressed four rows to get out of a talk, the mark in its corner unsaid (OR-14107).
  it('says a talk\'s mark in the corner among its ways, and leaves by it', async () => {
    const { page, driver: d } = await MonoBrowser.page(browser, { width: 1280, height: 800 },
      { site, query: '?world=kite&render=painted' });
    await MonoBrowser.scripted(page, 'kite');
    if (await page.locator('[data-action="put-away-map"]').count()) { await page.click('[data-action="put-away-map"]'); }
    await d.settle();
    const runner = new PageRunner(page, d), at = await runner.said() as Told;
    const clerk = [...at.offer!.primary, ...at.offer!.rest]
      .find(r => /^(howe__clerk#talk|talk_to\(howe__clerk)/.test(r.id))!;
    const talk = await runner.move(JSON.stringify({ act: clerk.id })) as Told;
    const mark = page.locator('[data-control="page-away"]'), id = await mark.getAttribute('data-action');
    const left = talk.offer!.rest.find(r => r.id === id)!;
    expect(left.label).toStartWith((await mark.getAttribute('aria-label'))!);
    expect(await page.locator('.dialogue').count()).toBe(1);
    const gone = await runner.move(JSON.stringify({ act: left.id })) as Told;
    expect([gone.error, await page.locator('.dialogue').count()]).toEqual([undefined, 0]);
    await page.close();
  }, 300000);
});

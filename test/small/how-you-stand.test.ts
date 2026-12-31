import { beforeAll, describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Tiny } from '../support/tiny';
import { PageCensus } from '../support/page-census';
import { OpeningPages, type EnginePage, type PageAct, type Settings } from '../../src/creation/opening-pages';
import { PartyAside, type Asided } from '../../src/creation/party-aside';
import { StandingPage } from '../../src/creation/standing-page';
import type { Frame } from '../../src/creation/protocol';
import { MenuTree } from '../../src/frame/menu-tree';
import { PlaceQuestion } from '../../src/frame/place-question';
import { StandingRow } from '../../src/frame/standing-row';
import { TimeRow } from '../../src/frame/time-row';
import { WaysRow } from '../../src/frame/ways-row';
import { Typography } from '../../src/presentation/typography';
import type { CombatScreen, HexDrawn, MemberRow } from '../../src/presentation/screen-types';
import { ReaderApp, type AppState } from '../../web/reader/reader-app';
import { AsideStands } from '../../web/reader/aside-stands';
import { AsideView } from '../../web/reader/aside-view';
import { GameMark } from '../../web/reader/game-mark';
import { PageActs } from '../../web/reader/page-acts';
import { Spectrum } from '../../web/reader/spectrum/spectrum';
import { ZxGrids } from '../../web/reader/spectrum/zx-grid';
import { ZxPlay } from '../../web/reader/spectrum/zx-play';

// The Spectrum without the aside (OR-13795, DR-630; the owner, 30 December: "it's hopefully a good demonstration that
// it's just a series of shortcuts to things the engine can do through the existing structures/top four actions
// "anyway"?"): every row and every word the party's aside gives (PartyAside) is come to by rows alone, from the place's
// own first page, on a phone with no key pressed. What is walked is all that the aside holds, whatever is added to it:
// a word of it said on no page here, or a page it opens that no row here opens, fails.
const yard = `
  Place yard "the yard" is room outdoors.
  Place lane "the lane" is room outdoors.
  Place kitchen "the kitchen" is room.
  Passage gate "the yard gate" is path between yard and lane.
  Passage door "the back door" is path between yard and kitchen.
  Thing well "the well" at yard { State full "The well is full.". Change draw "Draw a bucket" from full to full. }
  Thing pail "a pail" at yard { State dry "A dry pail.". State wet "A wet pail.".
    Change dip "Dip the pail" from dry to wet. }
  Thing bench "a bench" at yard { State bare "A bench.". State swept "A swept bench.".
    Change sweep "Sweep the bench" from bare to swept. }
  Person wat "Wat" at yard { Role "the carter". Ancestry human. Peaceable. Pronouns he. }
  Company party "You" of 2 at yard.`;
// In the pitch dark the turn to the rest of a place is a counted row among its four, and no control under them.
const cellar = `
  Place cellar "the cellar" is room underground.
  Place vault "the vault" is room underground.
  Place crypt "the crypt" is room underground.
  Place shaft "the shaft" is room underground.
  Place well "the well-room" is room underground.
  Passage p1 "an arch" is path between cellar and vault.
  Passage p2 "a low arch" is path between cellar and crypt.
  Passage p3 "a crack" is path between cellar and shaft.
  Passage p4 "a stair" is path between cellar and well.
  Company party "You" of 2 at cellar.
  Initially Assert unlit(cellar).`;
const party = [{ name: 'Ilse', raceId: 'human', classId: 'mage' }, { name: 'Odo', raceId: 'human', classId: 'warrior' }];
const hex: HexDrawn = { id: 'h', name: 'the fen about Hythe', cell: 1, ways: [], places: [
  { id: 'hythe', name: 'Hythe', kind: 'town', x: 0.5, y: 0.5, here: true },
  { id: 'mill', name: 'the mill', kind: 'site', x: 0.5, y: 0.8 }] };
// A company with something of everything the aside can hold: a wound and what ails, someone down, someone who follows,
// a light, food, coin, a floor, an aim followed, the hex, the map and the journal had.
const all = (screen: Frame['screen']): Partial<Frame['screen']> => ({
  party: screen.party.map((m, i): MemberRow => ({ ...m, ...i ? { hp: 0, fallen: 'Dying: 2 rounds left.' }
    : { hp: 1, conditions: ['Poisoned'] } })),
  people: [{ id: 'gil', kind: 'person', name: 'Gilbert Thorne, a delver', acts: [], companion: true, lame: true }],
  expedition: { ...screen.expedition, light: 'a lantern, six hours' },
  floors: [{ id: 'f2', n: 2, site: 's', title: 'Floor 2, the long gallery', here: true,
    facts: [['Leader', 'not met yet'], ['Way down', 'not found yet']] }],
  aims: [{ id: 'q', text: 'Find the miller. He is owed.', followed: true }],
  region: { land: {} }, surfaces: ['the_map', 'the_journal'], hex } as unknown as Partial<Frame['screen']>);

const spectrum: Settings = { size: 'usual', rolls: 'shown', render: 'spectrum' };
let frame: Frame;
beforeAll(async () => {
  const t = await Tiny.start(yard, { party, horizon: ['probing'] });
  frame = MenuTree.framed({ screen: t.screen, leaf: t.leaf } as unknown as Frame);
}, 20000);
const having = (more: Partial<Frame['screen']>): Frame => ({ ...frame, screen: { ...frame.screen, ...more } });
const app = (f: Frame, patch: Partial<AppState> = {}): ReaderApp & { state: AppState } => {
  const a = PageCensus.app(f, { options: spectrum, ...patch }) as ReaderApp & { state: AppState };
  a.setState = ((s: Partial<AppState>) => { a.state = { ...a.state, ...s }; }) as never;
  return a;
};
// A page a row comes to: what it says, and its rows by what each does; and how many presses it is from the place.
interface Seen { said: string[]; does: string[] }
type At = { place: Frame } | { page: EnginePage };
const Walk = {
  rows(at: At): { does: string; to?: At }[] {
    if ('place' in at) {
      const q = at.place.question!;
      return ZxPlay.listed(q).map(c => {
        const page = /^focus:(?:page|place):(\d+)$/.exec(c.command ?? '');
        const asks = /^focus:ask:(place:kind:.+)$/.exec(c.command ?? '');
        const ask = (focus: object): Frame => ({ ...at.place,
          question: MenuTree.question(at.place, { kind: 'place', ...focus }) }) as Frame;
        return { does: c.command ?? c.id,
          ...c.command === StandingRow.row.command ? { to: { page: StandingPage.of(at.place) } }
          : page ? { to: { place: ask({ page: Number(page[1]) }) } }
          : asks ? { to: { place: ask({ asking: asks[1] }) } }
            : {} };
      });
    }
    return at.page.rows.map(r => ({ does: Walk.act(r.act), ...Walk.to(r.act) }));
  },
  act: (a: PageAct): string => a.kind === 'opens' ? a.command : a.kind,
  to(a: PageAct): { to?: At } {
    return a.kind === 'standing' && a.at !== 'away' ? { to: { page: StandingPage.of(Walk.of, a.at) } }
      : a.kind === 'options' && !a.at ? { to: { page: OpeningPages.options(spectrum, { paused: true, alive: true }) } } : {};
  },
  of: undefined as unknown as Frame,
  // Every page come to by rows, and the fewest presses to each thing done.
  from(start: At, f: Frame): { seen: Seen; presses: Map<string, number> } {
    Walk.of = f;
    const presses = new Map<string, number>(), seen: Seen = { said: [], does: [] }, been = new Set<string>();
    for (let at = [start], n = 1; at.length && n < 12; n++) {
      at = at.flatMap(p => {
        if ('page' in p) {
          seen.said.push(p.page.ask, ...p.page.report ?? [], ...p.page.rows.flatMap(r => [r.label, r.aside ?? '']));
        }
        return Walk.rows(p).flatMap(r => {
          if (!presses.has(r.does)) { presses.set(r.does, n); }
          return r.to && !been.has(r.does) && been.add(r.does) ? [r.to] : [];
        });
      });
    }
    return { seen, presses };
  },
};
// Every word the aside holds, by the way to it, but ids, what is only drawn (a likeness, a figure, a hex's points) and
// what its rows are called; and every page it opens, with what its foot does.
const unsaid = /(^|\.)(id|name|linked|drawn|likeness|face|opens|act|press|site|tone|command)(\.|$)|^foot/;
const held = (of: unknown, at = ''): string[] => typeof of === 'string' ? [`${at}|${of}`]
  : of && typeof of === 'object' ? Object.entries(of).flatMap(([k, v]) => {
    const to = at ? `${at}.${k}` : k;
    return /^members\.\d+\.name$|^followers\.\d+\.name$/.test(to) || !unsaid.test(to) ? held(v, to) : [];
  }) : [];
const opened = (of: unknown): string[] => !of || typeof of !== 'object' ? [] : Object.entries(of).flatMap(([k, v]) =>
  k === 'opens' ? [(v as { command: string }).command] : opened(v));
const plain = (s: string) => Typography.plain(s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

describe('how you stand, in the Spectrum', () => {
  it('says every word the aside holds and opens every page it opens, by rows alone from the place', () => {
    const one = [frame.screen.party[0]!];
    const every = all(frame.screen);
    for (const more of [{}, every, { ...every, party: one }, { ...every, dark: true }]) {
      const f = having(more), { seen, presses } = Walk.from({ place: f }, f), aside = PartyAside.of(f);
      const said = seen.said.map(plain).join(' | ');
      expect(held(aside).length).toBeGreaterThan(8);
      // What is known hereabouts is the map's to say, where the map is a row (StandingPage).
      const mapped = !!PartyAside.land(f);
      expect(held(aside).filter(w => !(mapped && w.startsWith('hex.')) && !said.includes(plain(w.split('|')[1]!)))).toEqual([]);
      expect([...opened(aside), ...aside.foot.map(r => Walk.act(r.act))].filter(c => !presses.has(c))).toEqual([]);
    }
  });
  it('says and opens the same in a fight, where the aside is only read, but by the press on the place\'s name', () => {
    const allies = frame.screen.party.map(m => ({ id: m.id, hp: 3, maxHp: m.maxHp, statuses: [] }));
    const f = { ...having(all(frame.screen)), combat: { allies } as unknown as CombatScreen } as Frame;
    const { seen, presses } = Walk.from({ page: StandingPage.of(f) }, f), said = seen.said.map(plain).join(' | ');
    expect(held(PartyAside.of(f as Asided)).filter(w => !said.includes(plain(w.split('|')[1]!)))).toEqual([]);
    expect([opened(PartyAside.of(f as Asided)), [...presses.keys()]]).toEqual([[], ['options', 'ball', 'quit', 'new']]);
  });
  // The aside's mark and then its row had been two presses to each.
  it('is so many presses from the place: two by its name to each but a new life and one of several, and by its rows', () => {
    const f = having(all(frame.screen)), [ilse, odo] = f.screen.party as [MemberRow, MemberRow];
    const wants = [`view:hero:${ilse.id}`, `view:hero:${odo.id}`, 'view:journal', 'view:map', 'options', 'new', 'quit'];
    const named = Walk.from({ page: StandingPage.of(f) }, f).presses, walked = Walk.from({ place: f }, f).presses;
    expect(wants.map(w => 1 + named.get(w)!)).toEqual([3, 3, 2, 2, 2, 3, 3]);
    const row = walked.get(StandingRow.row.command!)!;
    expect(wants.map(w => walked.get(w)! - row)).toEqual([2, 2, 1, 1, 1, 2, 2]);
    // One who goes alone has their page a press nearer.
    const alone = having({ party: [ilse] });
    expect(1 + Walk.from({ page: StandingPage.of(alone) }, alone).presses.get(`view:hero:${ilse.id}`)!).toBe(2);
  });
  it('has four rows at the most, each with its words, and the way back no row of it', () => {
    const f = having(all(frame.screen));
    for (const page of [StandingPage.of(f), StandingPage.of(f, 'company'), OpeningPages.options(spectrum, { paused: true, alive: true })]) {
      expect(page.rows.length).toBeLessThanOrEqual(4);
      expect(page.rows.every(r => !!r.label.trim() && r.id !== 'back')).toBe(true);
      expect(page.away!.id).toBe('back');
    }
    expect(StandingPage.of(f).rows.map(r => r.label)).toEqual(['The company', 'Your aims', 'The map of the land', 'Options']);
    expect(StandingPage.of(f).rows[0]!.aside).toBe('Ilse: badly hurt, poisoned; Odo: Down. Dying: 2 rounds left.');
  });
});

describe('the quiet row to it', () => {
  const page = (n: number) => MenuTree.question(frame, { kind: 'place', page: n })!;
  it('stands on the last of the place\'s own pages alone, and no page gives up an act for it', () => {
    const of = page(0).place!.page, last = (of.own ?? of.of) - 1;
    for (let n = 0; n < of.of; n++) {
      const q = page(n), place = q.place!, listed = ZxPlay.listed(q);
      const extra = listed.filter(c => !PlaceQuestion.drawn(place).some(d => d.id === c.id));
      // What every other client draws is as it was.
      expect(PlaceQuestion.drawn(place).some(c => c.id === StandingRow.id)).toBe(false);
      expect(listed.slice(0, place.rows.length)).toEqual(place.rows);
      expect(extra).toEqual(n !== last || place.within ? [] : [StandingRow.row]);
    }
    // Where the last of them has its wait among the ways it asks for, there, after the wait (OR-13760).
    const asked = MenuTree.question(frame, { kind: 'place', asking: WaysRow.id })!;
    expect(page(last).place!.within).toBe(WaysRow.id);
    expect(ZxPlay.listed(asked).slice(-2).map(c => c.id)).toEqual([TimeRow.id, StandingRow.id]);
  });
  it('comes after the last of them in the pitch dark, whose own row turns the page, and is never a second turn', async () => {
    const t = await Tiny.start(cellar, { party, horizon: ['probing'] });
    const dark = MenuTree.framed({ screen: t.screen, leaf: t.leaf } as unknown as Frame), place = dark.question!.place!;
    expect(place.rows.map(r => r.id)).toContain(StandingRow.turn);
    expect(ZxPlay.listed(dark.question!)).toEqual(place.rows);
    expect(Walk.from({ place: dark }, dark).presses.get(StandingRow.row.command!)).toBeLessThan(4);
  }, 20000);
  it('stands in the line a turn to it alone would have had, under a last page that has its four', () => {
    const place = page(0).place!, rows = place.rows.slice(0, 4);
    const full = { ...place, rows, controls: [], lens: undefined } as never;
    expect(StandingRow.of(full)).toEqual([StandingRow.row]);
  });
});

describe('the Spectrum with no aside', () => {
  const drawn = (a: ReaderApp): string => {
    const was = ZxGrids.now;
    ZxGrids.now = () => ZxGrids.of(390, 844, 3);
    try { return renderToStaticMarkup(createElement(Spectrum.View, { app: a })); } finally { ZxGrids.now = was; }
  };
  it('draws neither the aside nor its mark, before play or in it, which the painted page keeps', () => {
    for (const patch of [{}, { aside: 'play' }, { phase: 'begin' }, { phase: 'loading', aside: 'before' }] as Partial<AppState>[]) {
      const a = app(frame, patch), painted = app(frame, { ...patch, options: { ...spectrum, render: 'painted' } });
      const of = (x: ReaderApp) => [GameMark, AsideView].map(v => renderToStaticMarkup(createElement(v.View, { app: x }))).join('');
      expect([AsideStands.open(a), of(a)]).toEqual([false, '']);
      expect(of(painted)).not.toBe('');
    }
    expect(drawn(app(frame))).not.toMatch(/game-mark|class="aside"/);
  });
  it('is opened by Escape from a place at rest and by a press on where one is, and put away by each way back', () => {
    const a = app(frame), html = drawn(a);
    expect(html).toMatch(/<button[^>]*class="zx-where"[^>]*data-control="where"/);
    ReaderApp.backOf(a);
    expect(a.state.standing).toBe('first');
    const page = drawn(a);
    expect(page).toContain(`<h1 class="zx-title" data-slot="header">${StandingPage.named}</h1>`);
    expect(page).toMatch(/data-control="rail-mark" data-action="back"/);
    expect(page).not.toContain('data-control="where"');
    PageActs.send(a, { kind: 'standing', at: 'company' });
    ReaderApp.backOf(a);
    expect(a.state.standing).toBe('first');
    ReaderApp.backOf(a);
    expect([a.state.standing, a.state.view]).toEqual([undefined, 'here']);
  });
  it('comes back from Options to the page it was opened from', () => {
    const a = app(frame, { standing: 'first' });
    PageActs.send(a, { kind: 'options' });
    expect(a.state.phase).toBe('options');
    PageActs.send(a, OpeningPages.options(spectrum, { paused: true, alive: true }).away!.act);
    expect([a.state.phase, a.state.standing]).toEqual(['play', 'first']);
  });
});

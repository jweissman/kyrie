import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { Choice } from '../../src/presentation/choice-list';
import type { PlaceAsked } from '../../src/frame/place-question';
import type { TalkAsked } from '../../src/frame/talk-question';
import { WayOut } from '../../src/frame/way-out';
import { MenuTree } from '../../src/frame/menu-tree';
import { MenuCensus } from '../support/menu-census';
import { PageCensus } from '../support/page-census';
import { TerminalPlace } from '../../src/cli/terminal-place';
import { ZxPlay } from '../../web/reader/spectrum/zx-play';
import { ReaderApp } from '../../web/reader/reader-app';
import { PageAway } from '../../web/reader/stage/page-away';
import type { Frame } from '../../src/creation/protocol';
import { Tiny } from '../support/tiny';

// What a page is gone back from by is no row of it (the owner, 17 December: "it should always be available in the play
// environment ('back', 'take your leave') without needing a menu item"; DR-540, OR-13457): the engine's one way out,
// drawn by each client in a place of its own, and a row only where the page has nothing else to press.
const row = (id: string, more: Partial<Choice> = {}): Choice =>
  ({ id, label: id, tone: 'way', command: `do(${id})`, ...more });
const back = row('place:back', { label: 'Back', command: 'focus:place' });
const place = (rows: Choice[], out?: Choice) =>
  ({ place: { rows, ...out ? { back: out } : {} } as unknown as PlaceAsked });
const desk = `
  Place room "the room" is room underground.
  Thing desk "a desk" at room { State shut "A desk.". State done "A desk.".
    ${['Dust', 'Wax', 'Tip', 'Oil'].map((x, i) => `Change c${i} "${x} the desk" from shut to done.`).join('\n')} }
  Company party "You" of 1 at room.
  Goal false.`;
describe('the way out of a page', () => {
  it('is the page\'s own, a row or not; the way the company came is a way, and no way out of a page', () => {
    expect([WayOut.of(place([row('a')], back)), WayOut.back(place([row('a')], back))]).toEqual([back, back]);
    expect([WayOut.of(place([back], back)), WayOut.back(place([back], back))]).toEqual([undefined, back]);
    const came = row('place:came', { label: 'Back to the hall' });
    expect([WayOut.of(place([came], came)), WayOut.back(place([came], came))]).toEqual([undefined, undefined]);
    const dismiss = row('talk:leave', { label: 'Leave it there…' });
    expect(WayOut.of({ talk: { rows: [], dismiss } as unknown as TalkAsked })).toEqual(dismiss);
    expect(WayOut.of(undefined)).toBeUndefined();
  });
  it('is drawn by every client apart from the four things there are to do', async () => {
    const t = await Tiny.start(desk, { horizon: ['probing'], unread: true });
    await t.perform('focus:ask:t__desk#look');
    const framed = MenuTree.framed({ entries: [], screen: t.screen, leaf: t.leaf } as unknown as Frame);
    const question = MenuTree.question(framed, { kind: 'place', asking: 't__desk#look' })!;
    const frame = { ...framed, question } as Frame, asked = question.place!;
    expect(asked.rows.map(r => r.label)).toEqual(['Dust', 'Wax', 'Tip', 'Oil'].map(x => `${x} the desk`));
    // The page: the × of its corner. The Spectrum: the cross of its console line. The terminal: back.
    expect(MenuCensus.html(frame)).toMatch(/data-control="page-away" data-action="place:back" aria-label="Back"/);
    expect(ZxPlay.scene(PageCensus.app(frame)).rail!.map(r => [r.label, r.glyph])).toContainEqual(['Back', 'away']);
    expect(TerminalPlace.offered(asked, new Map(), { all: [], shown: [] })?.back?.command).toBe('focus:place');
    // It stands there where it is a row of the page too: a brother's talk had its leave, in the aim's gold, below the
    // fold of the page, and no ×.
    const rowed = { ...frame, question: { place: { ...asked, rows: [...asked.rows.slice(1), asked.back!] } } } as Frame;
    expect(ZxPlay.away(PageCensus.app(rowed)).rail?.map(r => r.glyph)).toEqual(['away']);
    expect(renderToStaticMarkup(createElement(PageAway.View, { app: PageCensus.app(rowed) }))).toContain('aria-label="Back"');
    // And Escape, on the page and the Spectrum alike.
    const chosen: string[] = [], app = PageCensus.app(frame);
    ReaderApp.backOf(Object.assign(app, { choose: (c: Choice) => { chosen.push(c.command!); } }));
    expect(chosen).toEqual(['focus:place']);
  });
});

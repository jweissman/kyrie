import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { MenuTree } from '../../src/frame/menu-tree';
import { PlaceQuestion } from '../../src/frame/place-question';
import { TerminalPlace } from '../../src/cli/terminal-place';
import type { Frame } from '../../src/creation/protocol';
import { MenuCensus } from '../support/menu-census';

// Back and Yourself out of the four's frame (OR-8198; the owner, 11 December: "Back can become an icon on a nav-path
// that takes you back, so you could find it from the compass if you had to. 'Yourself' I think just becomes the person
// lens again, because that's basically what it is, so if we need it, we can give you the person lens from the
// beginning"). The engine's question says both, apart from its rows and controls: the way back (PlaceAsked.back), drawn
// by the page as the rail's back icon beside the compass, the terminal's back, the runner's page.back; the person lens
// (PlaceAsked.self) from the first page, the company's own acts on a page of their own, never turned to by next.
const yard = `
  Place yard "the yard" is room at 0, 0 outdoors.
  Place lane "the lane" is room at 0, 1 outdoors.
  Place kitchen "the kitchen" is room at 1, 0.
  Passage gate "the yard gate" is path between yard and lane.
  Passage door "the back door" is path between yard and kitchen.
  Thing well "the well" at yard { State full "The well is full.". Change draw "Draw a bucket" from full to full. }
  Thing pail "a pail" at yard { State dry "A dry pail.". State wet "A wet pail.".
    Change dip "Dip the pail" from dry to wet. }
  Thing bench "a bench" at yard { State bare "A bench.". State swept "A swept bench.".
    Change sweep "Sweep the bench" from bare to swept. }
  Person dog "Fly" at yard { Role "the yard dog". Species dog. Peaceable. }
  Person wat "Wat" at yard { Role "the carter". Ancestry human. Peaceable. Pronouns he. }
  Company party "You" of 1 at yard.`;
const asked = (framed: Frame, n: number) => MenuTree.question(framed, { kind: 'place', page: n }).place!;
const drawn = (framed: Frame, n: number) =>
  MenuCensus.html({ ...framed, question: MenuTree.question(framed, { kind: 'place', page: n }) } as Frame);
// The menu's markup alone (the place's ordered list of rows and its control line).
const menu = (html: string) => /<ol[^>]*class="led[^"]*"[\s\S]*?<\/ol>/.exec(html)?.[0] ?? '';

describe('the way back and the person lens', () => {
  it('stand out of the four: the way back on the compass, the person lens from the first page', async () => {
    const t = await Tiny.start(yard, { horizon: ['probing'] });
    const framed = MenuTree.framed({ screen: t.screen, leaf: t.leaf } as unknown as Frame);
    const first = asked(framed, 0), self = first.page.own!;
    // The first page: the four and the next page, nothing to go back to; the person lens given.
    expect(first.rows.length).toBeLessThanOrEqual(4);
    expect(first.controls.map(c => c.id)).toEqual([PlaceQuestion.more]);
    expect(first.back).toBeUndefined();
    expect(first.self).toMatchObject({ id: PlaceQuestion.person, label: 'Yourself', command: `focus:page:${self}`,
      on: false });
    // Next never turns to the person lens's page: the last of the place's has no next.
    expect(asked(framed, self - 1).controls).toEqual([]);
    // A page after the four: the way back to the page before, never a row nor a control.
    const second = asked(framed, 1);
    expect(second.back?.command).toBe('focus:page:0');
    expect([...second.rows, ...second.controls].map(r => r.id)).not.toContain(PlaceQuestion.back);
    // The person lens's page: the company's own, the character's page first; pressed, and turned back to the four.
    const mine = asked(framed, self);
    expect(mine.rows[0]?.command).toBe('view:company');
    expect(mine.self).toMatchObject({ on: true, command: 'focus:page:0' });
    expect(mine.back?.command).toBe('focus:page:0');
    // Off the first page's rows on every page: no Back, no Yourself, no character's page.
    for (let n = 0; n < self; n++) {
      expect(asked(framed, n).rows.map(r => r.command)).not.toContain('view:company');
    }
    // The page: the back icon and the person lens on the rail, out of the menu.
    const html = drawn(framed, 1);
    expect(html).toMatch(/<nav[^>]*scene-rail[\s\S]*data-choice="place:back"[\s\S]*<\/nav>/);
    expect(drawn(framed, 0)).toMatch(/class="act act-glyph rail-mark person-mark[^"]*"[^>]*data-choice="place:self"/);
    expect(menu(html)).not.toContain('place:back');
    expect(menu(drawn(framed, 0))).not.toMatch(/place:back|place:self|Yourself/);
    // The terminal: back and you; the runner: page.back and page.self.
    expect(TerminalPlace.offered(second, new Map(), { all: [], shown: [] })?.back?.command).toBe('focus:page:0');
    expect(PlaceQuestion.turns(first)).toMatchObject({ next: 'focus:page:1', self: `focus:page:${self}` });
    expect(PlaceQuestion.turns(second)?.back).toBe('focus:page:0');
  });
  it('is the way the company came into a site, on the first page', async () => {
    const t = await Tiny.start(yard, { horizon: ['probing'] });
    const framed = MenuTree.framed({ screen: t.screen, leaf: t.leaf } as unknown as Frame);
    const way = framed.screen.exits.find(e => e.destination.id.endsWith('kitchen'))!;
    const came = { ...framed, leaf: { ...framed.leaf, glance: { ...framed.leaf.glance!, back: way.id } } } as Frame;
    const first = asked(MenuTree.framed(came), 0);
    expect(first.back).toMatchObject({ id: PlaceQuestion.wayCame, label: 'The way back', tone: 'way' });
    expect(first.back?.command).toBeTruthy();
    expect(first.controls.map(c => c.id)).not.toContain(PlaceQuestion.back);
    expect(PlaceQuestion.previous(first)?.command).toBe(first.back!.command!);
  });
});

import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Tiny } from '../support/tiny';
import type { Witness } from '../../src/presentation/attest';
import { Fold } from '../../src/presentation/fold';
import { Compass } from '../../src/presentation/compass';
import { MenuTree } from '../../src/frame/menu-tree';
import { PlaceQuestion } from '../../src/frame/place-question';
import { WayOut } from '../../src/frame/way-out';
import { WaysRow } from '../../src/frame/ways-row';
import { TerminalPlace } from '../../src/cli/terminal-place';
import type { Frame } from '../../src/creation/protocol';
import { MenuCensus } from '../support/menu-census';
import { RailMarks } from '../../src/frame/rail-marks';
import { SceneRail } from '../../web/reader/stage/scene-rail';
import { PlayerView } from '../../src/presentation/player-view';

// Re-pinned on purpose (OR-8724; the owner, 18 December: "There should be no 'back' icon in the rail"): the way
// back is the fourth of the four again, the last of the rows, where there is somewhere to go back to
// (doc/design/menu-items.md rule 3, the owner's amendment of 15 December: "it should just be the fourth menu
// item"), never on the rail. OR-8198 (the owner, 11 December: "Back can become an icon on a nav-path that takes you
// back, so you could find it from the compass") had drawn it as the rail's back icon beside the compass; that half is
// taken back, the file keeping its name for its history. The other half stands: Yourself the person lens
// (PlaceAsked.self) from the first page, the company's own acts on a page of their own, never turned to by next,
// a lens of the rail's behind the diamond (DR-389: a day in the party's aside, and out again), by one glyph of its own,
// always the same, never the leader's calling emblem (OR-8724: "'yourself' should _not_ be a changing icon based on
// player class"). The engine's question says the way back as its last row and as PlaceAsked.back, which the terminal
// types as back and the runner lists as page.back.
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
  Person dog "Fly" at yard { Role "the yard dog". Species dog. Peaceable. }
  Person wat "Wat" at yard { Role "the carter". Ancestry human. Peaceable. Pronouns he. }
  Company party "You" of 1 at yard.`;
const asked = (framed: Frame, n: number) => MenuTree.question(framed, { kind: 'place', page: n }).place!;
const drawn = (framed: Frame, n: number) =>
  MenuCensus.html({ ...framed, question: MenuTree.question(framed, { kind: 'place', page: n }) } as Frame);
// The menu's markup alone (the place's ordered list of rows and its control line).
const menu = (html: string) => /<ol[^>]*class="led[^"]*"[\s\S]*?<\/ol>/.exec(html)?.[0] ?? '';

describe('the way back and the person lens', () => {
  it('the way back no row of a page turned to, and never on the rail; the person lens on it', async () => {
    const t = await Tiny.start(yard, { pages: true, horizon: ['probing'] });
    const framed = MenuTree.framed({ screen: t.screen, leaf: t.leaf } as unknown as Frame);
    const first = asked(framed, 0), self = first.page.own!;
    // The first page: the four alone (doc/design/menu-items.md rule 4: no More… at rest, every lens out, the rest a
    // lens away), nothing to go back to; the person lens given.
    expect(first.rows.length).toBeLessThanOrEqual(4);
    expect(first.controls).toEqual([]);
    expect(first.back).toBeUndefined();
    expect(first.self).toMatchObject({ id: PlaceQuestion.person, label: 'Yourself', command: `focus:page:${self}`,
      on: false });
    // Next never turns to the person lens's page: the last of the place's has no next.
    expect(asked(framed, self - 1).controls).toEqual([]);
    // A page after the four: the way back to the page before, no row nor control of it (WayOut).
    const second = asked(framed, 1);
    expect(second.back?.command).toBe('focus:page:0');
    expect(second.rows.length).toBeLessThanOrEqual(4);
    expect(WayOut.of({ place: second })).toMatchObject({ id: PlaceQuestion.back, label: 'Back', command: 'focus:page:0' });
    expect(second.rows.map(r => r.id)).not.toContain(PlaceQuestion.back);
    expect(second.controls.map(r => r.id)).not.toContain(PlaceQuestion.back);
    // The person lens's page: the company's own, the character's page first; pressed, and turned back to the four.
    const mine = asked(framed, self);
    expect(mine.rows[0]?.command).toBe('view:hero');
    expect(mine.self).toMatchObject({ on: true, command: 'focus:page:0' });
    expect(mine.back?.command).toBe('focus:page:0');
    expect(WayOut.of({ place: mine })?.command).toBe('focus:page:0');
    // Off the first page's rows on every page: no Back, no Yourself, no character's page.
    for (let n = 0; n < self; n++) {
      expect(asked(framed, n).rows.map(r => r.command)).not.toContain('view:hero');
    }
    // The page: the way back the × in its corner, never among the rows nor on the rail; the person lens on the rail (in
    // the menu, OR-13798), never among the rows. The first page has none, having nothing to go back to.
    const html = drawn(framed, 1), turned = { ...framed, question: MenuTree.question(framed, { kind: 'place', page: 1 }) };
    const rail = renderToStaticMarkup(createElement(SceneRail.View, { app: MenuCensus.app(turned as Frame) }));
    const cross = /data-control="page-away" data-action="place:back"/;
    expect([html, drawn(framed, 0)].map(x => cross.test(x))).toEqual([true, false]);
    expect(menu(html)).not.toMatch(/place:back/);
    expect(rail).not.toMatch(/place:back|back-mark/);
    expect(rail).toMatch(/person-mark[\s\S]*Yourself|Yourself[\s\S]*person-mark|data-choice="place:self"/);
    expect(menu(drawn(framed, 0))).not.toMatch(/place:back|place:self|Yourself/);
    // The terminal: back and you; the runner: page.back and page.self.
    expect(TerminalPlace.offered(second, new Map(), { all: [], shown: [] })?.back?.command).toBe('focus:page:0');
    expect(PlaceQuestion.turns(first)).toEqual({ at: 0, of: first.page.of, self: `focus:page:${self}` });
    expect(PlaceQuestion.turns(second)?.back).toBe('focus:page:0');
  });
  // The rail's marks look, and never act (OR-8624; the owner, 15 December: "a world change only ever a menu row").
  it('leaves every act of the world to the menu: no mark of the rail takes one', async () => {
    const t = await Tiny.start(yard, { pages: true, horizon: ['probing'] });
    const framed = MenuTree.framed({ screen: t.screen, leaf: t.leaf } as unknown as Frame);
    const marks = RailMarks.listed(framed).rail ?? [];
    const acts = new Set(PlayerView.choices(t.campaign).map(c => c.choice.id));
    expect([marks.length > 2, acts.size > 4]).toEqual([true, true]);
    expect(marks.flatMap(m => m.command ? [m.command] : []).filter(c => acts.has(c) || !/^focus:/.test(c))).toEqual([]);
  });
  // With the rest a turn away, two ways and no aim: the way out is one press further, among the ways (OR-13760).
  it('keeps the whole way out when the last slot belongs to the step back (OR-10337)', async () => {
    const t = await Tiny.start(yard, { pages: true, horizon: ['probing'] });
    const f = MenuTree.framed({ screen: t.screen, leaf: t.leaf } as Frame);
    const g = f.leaf.glance!, back = f.screen.exits.find(e => e.destination.id.endsWith('kitchen'))!.id;
    const primary = g.offer!.primary.filter(o => o.choice !== back);
    expect(primary).toHaveLength(3);
    const out = { to: 'green', command: 'travel:green', name: 'the green', minutes: 4, ways: ['door', 'gate'] };
    const offer = Compass.offered({ primary, rest: [] }, out)!;
    const frame = MenuTree.framed({ ...f, leaf: { ...f.leaf, glance: { ...g, offer, back,
      compass: { out, exhausted: false } } } } as Frame);
    const first = asked(frame, 0);
    expect(first.rows).toHaveLength(4);
    expect(first.rows.at(-1)?.id).toBe(PlaceQuestion.wayCame);
    const ways = MenuTree.question(frame, { kind: 'place', asking: WaysRow.id }).place!;
    expect(first.rows.filter(c => c.id === WaysRow.id)).toHaveLength(1);
    expect(ways.rows.filter(c => c.command === out.command)).toHaveLength(1);
    expect(ways.rows.map(c => c.label)).toContain('Out to the green');
    // Give the displaced third row the aim. It must now survive beside the ways.
    const held = MenuTree.kept(frame), id = primary[2]!.choice;
    const witness = { id, aspects: ['undertaking'], kind: 'choice' } as unknown as Witness;
    const marks = { ...held.marks, led: { ...held.marks.led, [id]: [Fold.step(id, [witness])] } };
    const gilded = PlaceQuestion.of({ ...frame, menu: { ...held, marks } })!;
    expect(gilded.rows.map(c => c.id)).toEqual([first.rows[0]!.id, id, WaysRow.id, PlaceQuestion.wayCame]);
  });
  it('is the way the company came into a site, on the first page', async () => {
    const t = await Tiny.start(yard, { pages: true, horizon: ['probing'] });
    const framed = MenuTree.framed({ screen: t.screen, leaf: t.leaf } as unknown as Frame);
    const way = framed.screen.exits.find(e => e.destination.id.endsWith('kitchen'))!;
    const came = { ...framed, leaf: { ...framed.leaf, glance: { ...framed.leaf.glance!, back: way.id } } } as Frame;
    const first = asked(MenuTree.framed(came), 0);
    // Named by where it goes (OR-8550, DR-231: "it should express where it's actually taking you").
    expect(first.back).toMatchObject({ id: PlaceQuestion.wayCame, label: 'Back to the kitchen', tone: 'way' });
    expect(first.back?.command).toBeTruthy();
    // Led among the four by the way itself (the yard's four lead with the kitchen's door): there is one row that goes
    // that way still (one row an intention: doc/design/menu-items.md rule 5), and it is the way back, the last of them.
    expect(first.rows.filter(r => r.command === first.back!.command)).toHaveLength(1);
    expect(first.rows.at(-1)?.id).toBe(PlaceQuestion.wayCame);
    // Not led by it: three led, then the way the company came, the fourth (OR-8724).
    const g = came.leaf.glance!, unled = { ...came, leaf: { ...came.leaf, glance: { ...g, offer: { ...g.offer!,
      primary: g.offer!.primary.filter(o => o.choice !== way.id) } } } } as Frame;
    const four = asked(MenuTree.framed(unled), 0);
    expect(four.rows.length).toBeLessThanOrEqual(4);
    expect(four.promoted).toBeLessThanOrEqual(3);
    expect(four.rows.at(-1)).toMatchObject({ id: PlaceQuestion.wayCame, command: first.back!.command });
    expect(first.controls.map(c => c.id)).not.toContain(PlaceQuestion.back);
    expect(PlaceQuestion.previous(first)?.command).toBe(first.back!.command!);
  });
});

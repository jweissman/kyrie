import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Tiny } from '../support/tiny';
import { PartyAside, type Asided } from '../../src/creation/party-aside';
import { SceneRail } from '../../web/reader/stage/scene-rail';

// Each probe on the kernel and the packages it reads (OR-407).
const start: typeof Tiny.start = (kyr, options = {}) => Tiny.start(kyr, { horizon: [], ...options });

// The company's own page always within reach (the owner's play, 27 November, OR-1685: "I couldn't even access the book
// without the Rail … minimally we may always want the book available, even if tucked away"). The engine says so of
// every resting scene (Rail.keep: the page it opens and its words, "Your character"), and since 28 December (DR-382) it
// is a row of the party's aside, one press from any page, and no longer the rail's, which holds the lenses behind their
// diamond and the compass alone; where the journal is earned, the book's own row stands instead.
const yard = `
  Place yard "the yard" is room at 0, 0 outdoors.
  Company party "You" of 1 at yard.`;
const framed = (t: Tiny, shown: string[] = []) =>
  ({ leaf: t.leaf, screen: { ...t.screen, surfaces: shown } }) as Asided;
const rows = (t: Tiny, shown?: string[]) => PartyAside.of(framed(t, shown)).rows
  .map(r => [r.choice.label, r.choice.command]);
const drawn = (t: Tiny, shown?: string[]) => renderToStaticMarkup(createElement(SceneRail.View, { app: {
  state: { frame: framed(t, shown) }, props: { query: new URLSearchParams() }, show: () => undefined,
  menu: { choices: [], scene: { near: [], far: [], subjects: [], still: [], you: [] } } } as never }));
const marks = (html: string) => [...html.matchAll(/<button[^>]*data-action="([^"]+)"/g)].map(m => m[1]);
describe('the company\'s own page', () => {
  it('is kept within reach with nothing earned, by the engine\'s hint, in the aside and not on the rail', async () => {
    const t = await start(yard, { party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior', level: 1,
      backgroundId: 'soldier' }] });
    expect(t.leaf.glance?.rail?.keep).toEqual({ view: 'hero', label: 'Your character' });
    expect(rows(t)).toEqual([['Your character', 'view:hero']]);
    const html = drawn(t);
    expect(marks(html)).toEqual(['explore', 'explore', 'lenses', 'explore']);
    expect(html).toMatch(/data-fold="folded"/);
    expect(html).toMatch(/opens-compass/);
    expect(html).toMatch(/data-slot="rail"/);
  });
  it('gives way to the book\'s own row where the journal is earned', async () => {
    const t = await start(yard, { party: [{ name: 'Odo', raceId: 'human', classId: 'mage', level: 1,
      backgroundId: 'scribe' }] });
    expect(rows(t, ['the_journal'])).toEqual([['Your book', 'view:journal']]);
    expect(marks(drawn(t, ['the_journal']))).toEqual(['explore', 'explore', 'lenses', 'explore']);
  });
});

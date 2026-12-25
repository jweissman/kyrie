import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Tiny } from '../support/tiny';
import { PartyAside, type Asided } from '../../src/creation/party-aside';
import { SceneRail } from '../../web/reader/stage/scene-rail';

// Each probe on the kernel and the packages it reads (OR-407).
const start: typeof Tiny.start = (kyr, options = {}) => Tiny.start(kyr, { horizon: [], ...options });

// The company's own page always within reach (the owner's play, 27 November, OR-1685: "I couldn't even access the book
// without the Rail … minimally we may always want the book available, even if tucked away"). It is one press from any
// page, in the party's aside, by the face of whom it is of (DR-389; a row of its own there for a day before), and no
// mark of the rail's, which holds the lenses behind their diamond, and the compass; the aim opens the page the aims are
// kept on, the notes where the journal is earned.
const yard = `
  Place yard "the yard" is room at 0, 0 outdoors.
  Company party "You" of 1 at yard.`;
const framed = (t: Tiny, shown: string[] = []) =>
  ({ leaf: t.leaf, screen: { ...t.screen, surfaces: shown } }) as Asided;
const opens = (t: Tiny, shown?: string[]) => {
  const a = PartyAside.of(framed(t, shown));
  return [...a.members.map(m => m.opens?.command), a.aim?.opens?.command];
};
const drawn = (t: Tiny, shown?: string[]) => renderToStaticMarkup(createElement(SceneRail.View, { app: {
  state: { frame: framed(t, shown) }, props: { query: new URLSearchParams() }, show: () => undefined,
  menu: { choices: [], scene: { near: [], far: [], subjects: [], still: [], you: [] } } } as never }));
const marks = (html: string) => [...html.matchAll(/<button[^>]*data-action="([^"]+)"/g)].map(m => m[1]);
describe('the company\'s own page', () => {
  it('is kept within reach with nothing earned, by the face in the aside and not on the rail', async () => {
    const t = await start(yard, { party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior', level: 1,
      backgroundId: 'soldier' }] });
    const who = t.screen.party[0]!.id;
    // The face opens it; the aim, with none held, opens nothing (OR-11561).
    expect(opens(t)).toEqual([`view:hero:${who}`, undefined]);
    const html = drawn(t);
    expect(marks(html)).toEqual(['explore', 'explore', 'lenses', 'explore']);
    expect(html).toMatch(/data-fold="folded"/);
    expect(html).toMatch(/opens-compass/);
    expect(html).toMatch(/data-slot="rail"/);
  });
  it('has the notes beside it, by the aim, where the journal is earned', async () => {
    const t = await start(yard, { party: [{ name: 'Odo', raceId: 'human', classId: 'mage', level: 1,
      backgroundId: 'scribe' }] });
    expect(opens(t, ['the_journal'])).toEqual([`view:hero:${t.screen.party[0]!.id}`, 'view:journal']);
    expect(marks(drawn(t, ['the_journal']))).toEqual(['explore', 'explore', 'lenses', 'explore']);
  });
});

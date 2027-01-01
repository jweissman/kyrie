import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { ToldOfPage } from '../../scripts/census/told-of-page';
import { JustTold } from '../../src/frame/just-told';
import { MenuTree } from '../../src/frame/menu-tree';
import { FourSeats } from '../../src/frame/four-seats';
import { PlaceRest } from '../../src/frame/place-rest';
import { RestingPage } from '../../src/frame/resting-page';
import { PlaceQuestion, type PlaceAsked } from '../../src/frame/place-question';
import { QuestionPages } from '../../src/frame/question-pages';
import type { Frame } from '../../src/creation/protocol';
import type { Choice } from '../../src/presentation/choice-list';

// Whom a page tells of is found on it (DR-500, OR-12662, OR-12663; doc/design/2026-12-27-why-clarity-stays-at-six.md:
// in thirteen blind plays two of every three people a page said were here had no row among its four, and the turn past
// the four said only "Ways, people, things and time ›"). A room with more people in it than a page has rows, two of
// whom have nothing to say.
const talks = (id: string, name: string, ask: string) => `
  Person ${id} "${name}" at room { Role "a drinker". Ancestry human. Peaceable. }
  Topic ${id}_asked with ${id} "${ask}" when at(actor, room) once { Says "'So it is,' they say.". }`;
const room = `
  Place room "the long room" is room indoors.
  Place yard "the yard" is room outdoors.
  Place cellar "the cellar" is room indoors.
  Place loft "the loft" is room indoors.
  Place stable "the stable" is room indoors.
  Passage door "the yard door" is door between room and yard.
  Passage steps "the cellar steps" is stair between room and cellar.
  Passage ladder "the loft ladder" is stair between room and loft.
  Passage hatch "the stable hatch" is door between room and stable.
  ${talks('oswy', 'Oswy Hart', 'Ask Oswy Hart about the deer')}
  ${talks('wat', 'Wat', 'Ask Wat about the well')}
  ${talks('bet', 'Bet Hart', 'Ask Bet Hart about the road')}
  ${talks('morwen', 'Morwen Ashlock', 'Ask Morwen Ashlock about the boats')}
  ${talks('sallow', 'Old Sallow', 'Ask Old Sallow about the war')}
  Person elspie "Elspie" at room { Role "a girl with a crook". Ancestry human. Peaceable. }
  Person payn "Payn" at room { Role "a tally-hand". Ancestry human. Peaceable. }
  Company party "You" of 1 at yard.
  Goal false.`;
const framed = (t: Tiny) => {
  const frame = MenuTree.framed({ screen: t.screen, leaf: t.leaf } as unknown as Frame);
  return { ...frame, question: MenuTree.question(frame, { kind: 'place', page: 0 }) } as Frame;
};
// The same page with nothing told, as its rows were laid out by their kinds alone.
const untold = (f: Frame, n = 0) => PlaceQuestion.of({ screen: f.screen, leaf: f.leaf, menu: MenuTree.kept(f) }, n)!;
// The turn to the rest, on the page or within its More ways… (OR-13760).
const turn = (p: PlaceAsked) => [...p.controls, ...p.lens ? [p.lens] : []].find(r => r.id === PlaceQuestion.more)!;
// The rows of the pages the first turns on to, in order.
const past = (first: PlaceAsked, at: (n: number) => PlaceAsked): Choice[] => {
  const from = Number(/\d+$/.exec(turn(first).command!)![0]);
  return Array.from({ length: first.page.own! - from }, (_, i) => at(from + i)).flatMap(p => p.rows);
};
const at = async () => {
  const t = await Tiny.start(room, { party: [{ name: 'Hild', raceId: 'human', classId: 'warrior' }], pages: true,
    horizon: ['belongings', 'probing'], unread: true });
  await t.play('To the long room');
  const f = framed(t), first = f.question!.place!;
  return { f, first, rows: past(first, n => MenuTree.question(f, { kind: 'place', page: n }).place!) };
};
describe('whom a page has just told of', () => {
  it('has them first on the page it turns to, and the rest in the order they had', async () => {
    const { f, rows } = await at(), read = ToldOfPage.read(f)!, told = [...read.named, ...read.behind];
    expect(told.length).toBeGreaterThan(1);
    const theirs = rows.slice(0, told.length), before = past(untold(f), n => untold(f, n));
    expect(theirs.filter(r => !told.some(name => r.label.includes(name)))).toEqual([]);
    expect(rows.slice(told.length).map(r => r.id))
      .toEqual(before.map(r => r.id).filter(id => !theirs.some(r => r.id === id)));
    expect(read.presses.every(p => p <= 1 + Math.ceil(told.length / QuestionPages.acts))).toBe(true);
  });
  it('gives them the places its own rows leave empty', async () => {
    const { f, first } = await at(), read = ToldOfPage.read(f)!, names = [...read.four, ...read.named, ...read.behind];
    const page = new RestingPage({ ...f, told: f.question!.told } as never, MenuTree.kept(f));
    const four = first.rows.slice(0, 1), seats = { ...FourSeats.of(page), four, kept: PlaceRest.kept(page, four) };
    const { pages } = PlaceRest.pages(page, seats), shown = pages[0]!.rows.slice(1);
    expect(shown.length).toBe(page.room - 1);
    expect(shown.filter(r => !names.some(n => r.label.includes(n)))).toEqual([]);
    expect(pages.slice(1).flatMap(p => p.rows).filter(r => pages[0]!.rows.includes(r))).toEqual([]);
  });
  it('says nobody is here whom no row reaches, and tells of them as taking no notice', async () => {
    const { f } = await at(), read = ToldOfPage.read(f)!, said = JustTold.words(f.question!.told!);
    expect(read.none).toEqual([]);
    expect(said).toContain('Elspie and Payn take no notice of you.');
    expect(said).not.toMatch(/(?:Elspie|Payn)[^.]* (?:is|are) here/);
  });
});

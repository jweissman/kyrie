import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Tiny } from '../support/tiny';
import { MenuTree } from '../../src/frame/menu-tree';
import { Itineraries } from '../../src/presentation/itinerary';
import { RowDepth } from '../../src/frame/row-depth';
import type { Frame } from '../../src/creation/protocol';
import { RowDepths } from '../../web/reader/stage/row-depths';
import { ChoiceRow } from '../../web/reader/stage/choice-row';
import { RowLines } from '../support/row-lines';

// A row's title on one line, on every client (the owner's playtest, 13 December, OR-8558), the cheap twin of the walk's
// census (test/label-length-walk). The engine gives words that hold the line (RowDepth.line: its intent on a phone, its
// title where there is room, else its intent), never a client's cutting; a lens's acts carry their depths as the four
// do; the page draws the words the engine says, its icons beside them, never on their line.
const yard = `
  Place yard "the yard" is room outdoors.
  Thing pump "the old pump" at yard {
    State whole "An old pump stands in the yard.". State apart "The old pump lies in pieces.".
    Change strip "Take the old pump apart, and lay its pieces along the wall of the yard" from whole to apart.
  }
  Company party "You" of 1 at yard.`;
const frame = (t: Tiny): Frame => MenuTree.framed({ title: '', screen: Itineraries.charted(t.campaign, t.screen),
  entries: [], leaf: t.leaf, opening: [], chronicle: [], transcript: { steps: [] } as unknown as Frame['transcript'] });
describe('a row\'s title on one line', () => {
  it('is the engine\'s: its intent on a phone, its title where there is room, else its intent', () => {
    const short = RowDepth.of('Go down'), long = RowDepth.of('Pole Ianto\'s fuel boat down the cut to Porthalen');
    const longest = RowDepth.of('Look at the hurdy-gurdy\'s wheel over Tomos\'s shoulder · Carlin tries it · one try');
    expect([RowDepth.line(short, true), RowDepth.line(short, false)]).toEqual(['Go down', 'Go down']);
    expect(RowDepth.line(long, true)).toBe('Pole Ianto\'s fuel boat');
    expect(RowDepth.line(long, false)).toBe(long.title);
    expect(RowDepth.line(longest, false)).toBe('Look at the hurdy-gurdy\'s wheel');
    // The page draws the same words (no matchMedia here: a desk).
    expect(RowDepths.words(longest, () => 'unread')).toBe('Look at the hurdy-gurdy\'s wheel');
  });
  it('is brought within a phone\'s line from a lens\'s long acts by their own words (the golden walk\'s seven)', () => {
    const cases: [string, string][] = [
      ['Sit down across from Morwen Ashlock and let her deal you in, a penny a hand', 'Sit down across from Morwen'],
      ['To the road between Porthalen and Brookfield', 'To the Porthalen–Brookfield road'],
      ['To the way into Tolleth and the Skerrow passage', 'To the way into Tolleth'],
      // Come to on the way home, where a journey is broken off in a field (OR-11135).
      ['Gather a handful of bleeding heart flowers', 'Gather bleeding heart flowers'],
      ['Gather a trailing strand of moneywort', 'Gather moneywort'],
      ['To open fields south-east of Brookfield', 'To open fields'],
      ['Help Hesper Lowe take the old pump apart', 'Help take the old pump apart'],
      ['Collect two sacks of charcoal for Wenna', 'Collect two sacks of charcoal'],
      ['Hold the boy\'s kite up into the wind', 'Hold the boy\'s kite up'],
      ['South-east: open fields south-east of Brookfield', 'South-east: open fields'],
      ['North-west: the country about Brookfield', 'North-west: the country']];
    for (const [title, intent] of cases) { expect([title, RowDepth.intent(title)]).toEqual([title, intent]); }
    // Never a particle left hanging where another head is whole ("Take the fiddle", not "… down").
    expect(RowDepth.intent('Take the fiddle down from over the settle')).toBe('Take the fiddle');
  });
  it('is carried by a lens\'s every act, as by the four', async () => {
    const t = await Tiny.start(yard, { horizon: ['probing'] });
    const lenses = frame(t).question?.lenses ?? {};
    const depths = Object.values(lenses).flatMap(l => Object.values(l.depths ?? {}));
    const strip = depths.find(d => /pump apart/.test(d.title));
    expect(strip).toBeDefined();
    expect(RowDepth.wide(strip!.intent)).toBe(false);
    expect(depths.every(d => d.intent.length <= RowLines.measures.page390)).toBe(true);
  });
  it('keeps the row\'s icons beside its words, right of them, never on their line', () => {
    const html = renderToStaticMarkup(createElement(ChoiceRow.Parts, { label: 'Ask Dai to join the company',
      indicator: { tone: null, companion: true, words: 'could join you', witnesses: [] } as never }));
    expect(html).toMatch(/<span class="n row-label"[^>]*>Ask Dai to join the company<\/span><span class="row-icons">/);
  });
  it('is measured against each client\'s line, from its own style and grid', () => {
    expect(RowLines.measures).toEqual({ page390: 34, page1280: 55, terminal: 74, spectrum1280: 36, spectrum390: 34 });
  });
});

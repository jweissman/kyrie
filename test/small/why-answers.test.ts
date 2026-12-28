import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MenuTree } from '../../src/frame/menu-tree';
import { MarkAsked } from '../../src/frame/mark-asked';
import { ChoiceList } from '../../src/presentation/choice-list';
import { Emphasis } from '../../src/presentation/emphasis';
import { Marks } from '../../src/presentation/marks';
import type { Frame } from '../../src/creation/protocol';
import type { ExitRow, Screen } from '../../src/presentation/screen-types';
import { LookbookApp } from '../../web/lookbook/lookbook-app';
import { ZxKeys, type ZxSet } from '../../web/reader/spectrum/zx-keys';
import { ZxPlay } from '../../web/reader/spectrum/zx-play';
import { ZxRows } from '../../web/reader/spectrum/zx-rows';
import { ZxScreen, type ZxParts } from '../../web/reader/spectrum/zx-screen';
import { Tiny } from '../support/tiny';

// The key that asks why answers wherever the page offers it (OR-12950; careful-reader-v3-14, P44, P45, P108): on the
// road into Streamvillage, the gold on "To Elara's house", and at the Mint's red way in, "D why" had said again the
// line that stood under the row, and nothing on the page changed. It says what the colour says of the act, how that
// is known, and of a danger the signs it is read from; pressed again it is put away; and where it would say nothing
// it is not offered.
const road = `
  Place lane "the lane" is room outdoors.
  Place hall "the hall" is room indoors.
  Place mill "the mill" is room indoors.
  Passage door "the door" is door between lane and hall.
  Passage track "the track" is path between lane and mill.
  Company party "You" of 1 at lane.
  Person keeper "Ida" at lane { Role "a widow". Ancestry human. Peaceable. Pronouns she. }
  Entity matter: fact "The mill is shut.".
  Topic asked with keeper "Ask Ida about the mill" when not knows(actor, matter) once { Says "Shut.". On discuss { Assert knows(actor, matter). } }
  Objective home when true until been(party, hall) toward hall "Find the hall.".
  Goal false.`;
class Page {
  static scene(t: Tiny): ZxParts {
    const frame = MenuTree.framed({ screen: t.screen, leaf: t.leaf, title: '' } as unknown as Frame, t.session.focus);
    return ZxPlay.scene(LookbookApp.of({ frame }, 'spec'));
  }
  // What the page says under its rows once the key is pressed, from what it said before (said: a key's words standing).
  static pressed(parts: ZxParts, lit: number, said?: string): string {
    let now = said;
    const set = { say: (s?: string) => { now = s; } } as unknown as ZxSet;
    ZxKeys.key('d', { parts, rows: parts.rows, lit, pages: 1, page: 0, ...said ? { said } : {} }, set);
    return now ?? ZxRows.said(parts.rows[lit]!);
  }
  static offered(parts: ZxParts, lit: number): boolean {
    const html = renderToStaticMarkup(createElement(ZxScreen.View, { parts: { ...parts, lit } }));
    return html.includes(`<span class="zx-foot-item">${ZxScreen.asks}</span>`);
  }
}
describe('the key that asks why', () => {
  it('changes what the page says at every row it is offered at, and is offered at no other', async () => {
    const t = await Tiny.start(road, { horizon: [], pages: true });
    t.follow('home');
    const parts = Page.scene(t), marked = parts.rows.filter(r => r.tone);
    expect(marked.length).toBeGreaterThan(1);
    parts.rows.forEach((r, i) => {
      const before = ZxRows.said(r), after = Page.pressed(parts, i);
      expect([r.label, Page.offered(parts, i)]).toEqual([r.label, after !== before]);
      expect(Page.offered(parts, i)).toBe(!!r.tone);
      if (after !== before) { expect(Page.pressed(parts, i, after)).toBe(before); }
    });
    const gold = parts.rows.find(r => r.tone === 'gold')!;
    expect(gold.why).toBe(`${Emphasis.asked.undertaking} Find the hall.`);
  });
  it('has all the room it needs, and is not cut where the line under the rows is', async () => {
    const t = await Tiny.start(road, { horizon: [], pages: true });
    const why = Page.scene(t).rows.find(r => r.why)!.why!;
    const { ZxSaid } = await import('../../web/reader/spectrum/zx-said');
    const html = renderToStaticMarkup(createElement(ZxSaid.View, { said: why, asked: why, rows: [], fixed: false }));
    expect(html).toContain(`data-said="${why.replaceAll("'", '&#x27;')}"`);
  });
  // The hand come to another row puts the words away, and the rows must not move from under it (OR-12965).
  it('keeps its room once put away, so that no row moves from under the hand', async () => {
    const t = await Tiny.start(road, { horizon: [], pages: true }), parts = Page.scene(t);
    const { ZxSaid } = await import('../../web/reader/spectrum/zx-said');
    const kept = ZxSaid.keeps('Why.', parts), away = ZxSaid.keeps(undefined, parts, kept), other = { ...parts, rows: [] };
    expect([ZxSaid.still(kept, parts), ZxSaid.roomed(kept, parts)]).toEqual(['Why.', 'Why.']);
    expect([ZxSaid.still(away, parts), ZxSaid.roomed(away, parts)]).toEqual([undefined, 'Why.']);
    expect([ZxSaid.roomed(away, other), ZxSaid.keeps(undefined, parts)]).toEqual([undefined, undefined]);
  });
  // "Into the mint of the dead": a warning that said "By every sign", and named none.
  it('names the signs a way is feared by: what stands there to say so, and how many they are', () => {
    const post = 'A signpost says, ‘Turn back, if you are fewer than four.’';
    const exit = { id: 'down', kind: 'exit', name: 'the threshold', destination: { id: 'mint', name: 'the mint', kind: 'room' },
      transition: 'descend', passage: 'stair', visited: false, warded: true, signs: [post],
      acts: [{ id: 'go(down,mint)', label: 'Go', command: 'go(down,mint)', does: 'go' }] } as unknown as ExitRow;
    const at = (...levels: number[]) => ({ people: [], things: [], exits: [exit], elapsed: 8, camp: [], unplaced: [],
      party: levels.map((level, i) => ({ id: `m${i}`, name: `M${i}`, hp: 5, level })) }) as unknown as Screen;
    const marked = (screen: Screen) => Marks.on(screen, [ChoiceList.ways(screen.exits)])[0]!.choices[0]!;
    const signs = (screen: Screen) => marked(screen).marks![0]!.signs;
    expect(signs(at(1, 1))).toEqual([post, 'There are two of you, of the first level.']);
    expect(signs(at(3, 1))?.at(-1)).toBe('There are two of you, the strongest of the third level.');
    expect(signs(at(1))?.at(-1)).toBe('You are alone, and of the first level.');
    const leaves = [{ witnesses: [{ aspects: ['danger'], grounds: [{ aspect: 'danger', source: 'perception', signal: 'latent',
      said: Marks.ward.said, signs: signs(at(1, 1)) }] }] }] as never;
    expect(MarkAsked.said(MarkAsked.of(leaves), true)).toBe(`${Emphasis.asked.danger} ${Marks.ward.said} ${post}`
      + ' There are two of you, of the first level.');
  });
  it('has a sentence for every colour a row is marked in', () => {
    for (const aspect of [...Emphasis.precedence, 'companionship']) { expect(Emphasis.asked[aspect]).toMatch(/^[A-Z].*\.$/); }
  });
});

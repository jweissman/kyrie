import { describe, expect, it } from 'bun:test';
import { RowTall } from '../../web/reader/stage/row-tall';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Glanced } from '../support/glanced';
import { Tiny } from '../support/tiny';
import { PartyAside } from '../../src/creation/party-aside';
import { FourWords } from '../../src/frame/four-words';
import { RowDepth } from '../../src/frame/row-depth';
import { Told } from '../../web/reader/stage/told';
import type { Frame } from '../../src/creation/protocol';

// The painted place at rest has three places to look, in one column, in three sizes of letter: its name, what is told,
// and what one can do (OR-13798; the owner, 30 December: "an extremely strict UI budget", DR-631). Held on place.css as
// written, and in the engine for what each row and the menu say; scripts/looks counts the places and sizes on the page
// itself, and the pictures at 1280 and 390 were looked at.
const css = readFileSync('web/reader/place.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const upright = css.slice(css.indexOf('@media'));
const rule = (selector: string, of = css) => {
  const at = of.indexOf(`${selector} {`);
  return at < 0 ? '' : of.slice(at, of.indexOf('}', at) + 1);
};
const cottage = `
  Place village "Withy" is settlement.
  Place yard "the yard" is room within village outdoors.
  Place lane "the lane" is room within village outdoors.
  Place stones "the fallen stones" is room within village outdoors.
  Passage gate "the gate" is path between yard and lane.
  Passage track "the track" is path between lane and stones.
  Company party "You" of 1 at yard.
  Objective gone when true toward stones "Your sister went out, and did not come back. Look for your sister.".
  Goal false.`;
const played = async () => {
  const t = await Tiny.start(cottage, { horizon: ['probing', 'inhabitants'] });
  const { screen, leaf, question } = Glanced.of(t.session).frame();
  // The four's titles, every way out leading to a place of the name given.
  const titles = (name: string) => [...FourWords.titles({ glance: leaf.glance!, menu: question!.resting as never,
    screen: { ...screen, exits: screen.exits.map(e => ({ ...e, destination: { ...e.destination, name } })) } })
    .values()];
  return { t, titles };
};

describe('the painted place at rest', () => {
  it('is one pane on one ground, its painting undimmed', () => {
    const pane = rule('.world-page.scale-scene .world-body > .focus');
    expect(pane).toContain('background: var(--ground)');
    expect(pane).toContain('right: var(--menu-r)');
    expect(pane).toContain('width: var(--menu-w)');
    expect(css).toContain('.scenery img { filter: none; }');
    expect(css).toContain('.scenery::after { content: none; }');
    // No second ground in it: none under what is told, none under a row at rest.
    expect(rule('.world-page.scale-scene .focus > .glance > .told-col')).not.toContain('background');
    expect(css).toMatch(/\[data-considered\], \[data-taken\]\) \{ background-color: transparent; \}/);
  });
  it('stands its rows at the foot of the pane, inside the safe zone, what is told giving way before them', () => {
    expect(rule('.world-page.scale-scene .world-body > .focus')).toContain('bottom: calc(var(--safe-b) - var(--pane-b))');
    expect(rule('.world-page.scale-scene .world-body > .focus', upright)).toContain('var(--safe-b) var(--safe-l)');
    const shrink = (r: string) => Number(/flex: 0 (\d+) auto/.exec(r)?.[1]);
    expect(shrink(rule('.world-page.scale-scene .focus > .glance > .told-col')))
      .toBeGreaterThan(100 * shrink(rule('.world-page.scale-scene .focus > .glance > .do-col')));
  });
  it('holds a long telling to eight lines on a phone, read in its own room, the painting and the rows left standing', () => {
    expect(rule('.world-page.scale-scene', upright)).toContain('--told-max: 8lh');
    expect(rule('.world-page.scale-scene .focus > .glance > .told-col')).toMatch(/max-height: min\(var\(--told-max\), var\(--told-fit, 100vh\)\);[^}]*overflow: hidden auto/);
  });
  it('has three sizes of letter and no other', () => {
    const types = [...css.matchAll(/font: var\((--type-[a-z-]+)\)/g)].map(m => m[1]!);
    expect([...new Set(types)].toSorted()).toEqual(['--type-choice', '--type-tell-lead', '--type-title']);
    expect(css).not.toMatch(/font-size/);
  });
  it('never cuts a row\'s words: they go on to a second line', () => {
    expect(css).toMatch(/\.choice-row\.choice-row \{ display: block;[^}]*white-space: normal/);
    expect(css).not.toContain('ellipsis');
  });
  it('has the same rows and the same three sizes in a talk and at a counter, on the same foot', () => {
    const talk = readFileSync('web/reader/talk.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    const types = [...talk.matchAll(/font: var\((--type-[a-z-]+)\)/g)].map(m => m[1]!);
    expect([...new Set(types)].toSorted()).toEqual(['--type-choice', '--type-tell-lead', '--type-title']);
    // One rule for a row, whichever page it is on: its height, its mark on its edge, its words never cut.
    for (const part of ['.choice-row.choice-row { display: block;', '.choice-row.choice-row > .row-mark { left: 0; }',
      '.choice-row.choice-row > .row-label { display: inline;']) {
      expect(css).toContain(`:is(.world-page.scale-scene .focus [data-slot="menu"], .talk .answer)\n  ${part}`);
    }
    expect(talk).toMatch(/justify-content: flex-end;[^}]*calc\(var\(--safe-b\) - 14px\) 0; \}/);
  });
  // DR-682 (the owner, 31 December: "a fan of the most compact"). What is drawn: test/row-spacing-browser.
  it('stands its rows touching by a mouse, a wrapped one with more air, and a finger\'s height under a finger', () => {
    const by = '@media (min-width: 601px) and (pointer: fine) and (not (any-pointer: coarse)) {';
    const mouse = css.split(by)[1]!.split('\n}')[0]!;
    expect(mouse).toContain('--choice-h: 32px; --row-gap: 0px;');
    expect(mouse).toMatch(/\[data-tall\], \.opened[^{]*\{[^}]*padding-block: 8px/);
    expect(mouse).toMatch(/:is\(\.sel, :focus-visible\) \{ box-shadow: inset 0 0 0 1\.5px/);
    expect(css.split('--choice-h: 32px').length).toBe(2);
    expect([32, 33.4, 51, 59].map((high) => RowTall.tall(high, 32, 19.4))).toEqual([false, false, true, true]);
  });
  it('says a ware\'s facts under its name on every row of a counter on a phone, and beside no row there', () => {
    expect(upright).toMatch(/\.trade-list \.choice-row\.choice-row > \.row-aside \{ display: block; margin: 0; \}/);
  });
  it('says its name over what is told, and neither the day, the weather, the coin nor the food', async () => {
    const { t, titles } = await played();
    const name = renderToStaticMarkup(createElement(Told.Name, { frame: { screen: t.screen, leaf: t.leaf } as Frame }));
    expect(name.replace(/<[^>]+>/g, '')).toBe('The yard');
    // The menu says them: the hour and the day, where the place stands, the food and the coin.
    const aside = PartyAside.of({ title: 'Withy', screen: t.screen, leaf: t.leaf } as never);
    expect(aside.when?.hour).toMatch(/^Day 1, /);
    expect(aside.where).toBe('Withy');
    // And a row that takes an aim up as it goes says by which way, in its own words.
    // Never twice, where they name it already.
    expect(titles('the lane')).toContain('Set out to look for your sister, by the lane');
    expect(titles('your sister')).toContain('Set out to look for your sister');
  });
  it('stands beside a row\'s words only what it costs, takes or risks, and leaves the rest to a second look', () => {
    const depth = { stake: '2h · unlikely', intent: 'Work out the wheel' };
    expect(RowDepth.beside(depth, 'Work out the wheel', 'your aim')).toBe('2h · unlikely');
    expect(RowDepth.further(depth, 'Work out the wheel', 'your aim')).toBe('your aim');
    expect(RowDepth.beside({}, 'Talk to Gil', 'might come along')).toBeUndefined();
    expect(RowDepth.beside({}, 'To the gate', '1h 20m')).toBe('1h 20m');
    expect(RowDepth.beside({}, 'Sell the lamp', '3 coin')).toBe('3 coin');
    expect(RowDepth.beside({}, 'To the gate of Streamhold', '27 coin')).toBeUndefined();
  });
});

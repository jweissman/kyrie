import { afterEach, describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ChoiceRow } from '../../web/reader/stage/choice-row';
import { RowWords } from '../../web/reader/stage/row-words';
import { Worded } from '../../src/presentation/worded';
import { OpeningPages } from '../../src/creation/opening-pages';
import { MonoBrowser } from '../support/mono-browser';
import { Battle } from '../../src/arena';
import { Content } from '../../src/content';
import { CombatModel } from '../../src/ui/combat-model';
import { ChoiceList } from '../../src/presentation/choice-list';

// The one choice row's construction (the owner, 24 November, OR-188: a row drawn beside the menu with no indicator,
// an arrow standing at its left in its words): every row has its indicator, the neutral line where it is nothing in
// particular; its words carry no sign of their own (an arrow, an icon, a glyph, anything drawn only to be seen), its
// one icon given as its glyph. Under test such a row fails the spec that draws it; in play it is said in the console.
const button = (label: Parameters<typeof ChoiceRow.Button>[0]['label'], more: object = {}) =>
  renderToStaticMarkup(createElement(ChoiceRow.Button, { data: { action: 'a' }, label, ...more }));
afterEach(() => { RowWords.strict = false; RowWords.refused.length = 0; });

describe('the one row is made with its indicator and no sign of its own in its words', () => {
  it('draws the neutral indicator where no tone or kind is given', () => {
    expect(button('Out to the churchyard')).toMatch(/<i class="prism-bar row-mark neutral"/);
  });
  it('refuses words that carry a sign of their own', () => {
    RowWords.strict = true;
    const arrow = createElement('span', { className: 'compass-arrow', 'aria-hidden': true }, '←');
    expect(() => button([arrow, 'Out to the churchyard'])).toThrow(/carried a sign of their own/);
    expect(() => button([createElement('span', { 'aria-hidden': 'true' }, '→'), 'On'])).toThrow();
  });
  it('lets an icon be given as the row\'s glyph, and words hidden from a reader stay words', () => {
    RowWords.strict = true;
    expect(button('The rest of the ways', { glyph: 'the_compass' })).toMatch(
      /<span class="n row-label">The rest of the ways<\/span><span class="row-icons"><svg[^>]*row-glyph/);
    expect(() => button(createElement('span', { 'aria-hidden': true }, 'The encyclopedia'))).not.toThrow();
  });
  // OR-8547 (the owner, 13 December: "We should not mix icons into the label of a menu action item which should be
  // forbidden by our design system (and ideally an error in some preprod build …)"): refused by the engine's own check
  // of the rows it hands a client, before play and in it, and by the page's, which a walked build's address (?strict)
  // makes an error, as every browser walk asks.
  it('refuses a sign among the letters, in the engine\'s check and the page\'s, and every browser walk is strict', () => {
    const signs = ['⚔ Attack the rat', 'Go on →', '★ Rest', '🔥 Make camp', '♦ Look'];
    expect(signs.map(w => Worded.signed(w))).toEqual(signs.map(() => true));
    const plain = ['Ask Dai’s price — 2½ coin…', 'The way in (shut)', 'Torch ×3', 'Dé Domhnaigh, 5–6'];
    expect(plain.map(w => Worded.signed(w))).toEqual(plain.map(() => false));
    expect(Worded.page({ id: 'options', rows: [{ id: 'a', label: '⚙ Options' }, { id: 'b', label: 'Back' }] }))
      .toEqual([{ act: 'a', stage: 'page options', words: '⚙ Options' }]);
    const options = ([undefined, 'settings', 'page', 'dice', 'saves', 'more'] as const).map(at => OpeningPages.options(
      { size: 'usual', rolls: 'shown' }, { paused: true, read: true, local: true, ...at ? { at } : {} }));
    for (const page of [OpeningPages.title(), OpeningPages.begin(), ...options,
      ...[true, false].map(playing => ({ id: 'aside', rows: OpeningPages.foot(playing, playing) })), OpeningPages.ball([], true), OpeningPages.closed(true)]) {
      expect(Worded.page(page)).toEqual([]);
    }
    RowWords.strict = true;
    for (const w of signs) { expect(() => button(w)).toThrow(/carried a sign of their own/); }
    for (const w of plain) { expect(() => button(w)).not.toThrow(); }
    expect(['', '?world=s0', '?render=spectrum'].map(q => MonoBrowser.dressed(q))).toEqual(
      ['?render=painted&strict', '?world=s0&render=painted&strict', '?render=spectrum&strict']);
  });
  // A move that could be made at one foe alone had read "Fist → the old buck rat" (28 December).
  it('names the one foe a move can be made at in words, a fight\'s rows by the engine\'s check too', () => {
    const battle = new Battle({ id: 'bout', combatants: [new Content('w').character('warrior', 'w', 'fighters', 'human'),
      new Content('r').creature('rat', 'r', 'goblins', 1)], abilities: Content.abilities }, 'row-contract');
    while (battle.state.actor !== 'w' && !battle.state.outcome) { battle.step(battle.legalCommands()[0]!); }
    const rows = ChoiceList.combat(CombatModel.build(battle)).flatMap(x => x.choices);
    expect(rows.filter(r => r.targets?.length).map(r => r.label)).toContainEqual(expect.stringMatching(/^\w.*: \w/));
    expect(Worded.rows(rows, 'fight')).toEqual([]);
  });
});

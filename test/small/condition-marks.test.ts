import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { TerminalMenus } from '../../src/cli/terminal-menus';
import { Content } from '../../src/content';
import type { ConditionInstance } from '../../src/creature';
import { Conditions } from '../../src/ports/conditions';
import { ConditionMarks } from '../../src/presentation/condition-marks';
import { Emblems } from '../../src/presentation/emblems';
import { Signs } from '../../src/presentation/signs';
import type { CombatantRow } from '../../src/presentation/screen-types';
import { FightCard } from '../../web/reader/stage/fight-card';
import { FightWorn } from '../../web/reader/stage/fight-worn';

// What someone in a fight is under, on their own card (OR-11335, DR-425; the owner, 25 December: "if you have a
// condition, it should be right there on your card as a glyph with a pip holding the number of turns"): the engine's
// rows, a glyph and a count each, drawn on either side's card alike; the terminal has the same names and counts.
const laid = (...worn: [string, number, ConditionInstance['clock']?][]) =>
  ConditionMarks.of(worn.map(([id, remaining, clock]) => ({ id, remaining, ...clock ? { clock } : {} })));
const row = (statuses: CombatantRow['statuses']): CombatantRow => ({ id: 'w', name: 'Wenna Hale', line: '', hp: 10,
  maxHp: 10, mana: 0, maxMana: 0, acting: false, down: false, statuses });
const card = (statuses: CombatantRow['statuses'], foe = false) =>
  renderToStaticMarkup(createElement(FightCard.Side, { fighters: [row(statuses)], foe }));
describe('what someone in a fight is under', () => {
  it('has each condition once, those that hurt first, with its turns left where a fight counts them', () => {
    const marks = laid(['blessed', 10], ['bleed', 2], ['bleed', 3], ['poisoned', 4, 'world-time'],
      ['high_ground', 100]);
    expect(marks.map(m => [m.name, m.turns, !!m.helps])).toEqual([['Bleeding', 3, false], ['Poisoned', undefined, false],
      ['Blessed', 10, true], ['On the high ground', undefined, true]]);
    expect(marks[0]!.said).toStartWith('Bleeding, 3 turns left: ');
    expect(laid(['bleed', 1])[0]!.said).toStartWith('Bleeding, 1 turn left: ');
    // A place's law is everyone's, told once for the fight.
    const law = Object.entries(Content.statuses).find(([, c]) => c.law)![0];
    expect(laid([law, 5])).toEqual([]);
  });
  it('has a glyph of its own kind for every condition there is but a law, and a sign for a client drawn in text', () => {
    const { kinds = {} } = Emblems.sets.conditions!, drawn = Object.values(kinds).flat();
    expect(Object.entries(Content.statuses).filter(([id, c]) => !c.law && !drawn.includes(Conditions.resolve(id)))
      .map(([id]) => id)).toEqual([]);
    expect(Object.keys(kinds).filter(g => !Emblems.has(g) || !Signs.emblem(g))).toEqual([]);
    expect(drawn).toHaveLength(new Set(drawn).size);
  });
  it('is drawn on either side\'s card alike: a glyph each, its turns in a pip, and no pip where it has no count', () => {
    const marks = laid(['bleed', 3], ['poisoned', 4, 'world-time'], ['blessed', 10]);
    for (const foe of [false, true]) {
      const html = card(marks, foe), each = html.split('<li data-condition=').slice(1);
      expect(each.map(li => [/^"(\w+)"/.exec(li)![1], /<svg/.test(li), /class="pip">(\d+)</.exec(li)?.[1],
        /helps/.test(li)])).toEqual([['bleed', true, '3', false], ['poisoned', true, undefined, false], ['blessed', true, '10', true]]);
      // Its name and what it does, to a reader always.
      expect(html).toContain(`aria-label="${marks[0]!.said.replaceAll('\'', '’')}"`);
    }
    expect(card([])).not.toContain('worn');
  });
  it('has a dance last, with the steps of its figure so far, in words where a count would stand (OR-13702)', () => {
    const danced = (...steps: string[]) => ConditionMarks.of([{ id: 'sword_dance', remaining: 999, steps }, { id: 'bleed', remaining: 3 }]);
    const marks = danced('flourish', 'guard');
    expect(marks.map(m => m.steps)).toEqual([undefined, ['a flourish', 'a guard']]);
    expect(ConditionMarks.brief(marks[1]!)).toBe('The dance: a flourish, a guard');
    expect(marks[1]!.said).toStartWith('The dance, so far a flourish, then a guard: ');
    expect(card(marks)).toContain('<b aria-hidden="true" class="pip figure">a flourish, a guard</b>');
    // One not begun has its glyph alone.
    expect(card(danced())).not.toContain('pip figure');
  });
  it('is said where it is looked at, and nothing is said where nothing is', () => {
    const fighters = [row(laid(['bleed', 3], ['blinded', 2]))];
    const said = () => renderToStaticMarkup(createElement(FightWorn.Said, { fighters }));
    expect(said()).toBe('');
    FightWorn.looked.look('w/blinded');
    try { expect(said()).toContain('Blinded, 2 turns left'); } finally { FightWorn.looked.look(); }
    // Those past the card's room, from the first of them.
    FightWorn.looked.look('w/1');
    try { expect(said()).toContain('>Blinded 2<'); } finally { FightWorn.looked.look(); }
  });
  it('is written by the terminal with the same names and counts, each after its sign', () => {
    const line = TerminalMenus.fighters({ combatants: [{ name: 'Wenna', hp: 4, maxHp: 10, team: 'fighters',
      statuses: [{ id: 'bleed', remaining: 3 }, { id: 'blessed', remaining: 10 }] }] }, 0 as never)[0]!;
    expect(line).toBe('Wenna · ████░░░░ badly hurt · ♦ Bleeding 3, ☼ Blessed 10');
  });
});

import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { Choice } from '../../src/presentation/choice-list';
import type { ReaderApp } from '../../web/reader/reader-app';
import { FightStage } from '../../web/reader/stage/fight-stage';
import { Told } from '../../web/reader/stage/told';

// The page beside the engine's two rules of the blind playtest (foregone-fight, dice-behind): a fight the page never
// had to ask about is told by its end, a sentence of who fell, what it cost and the way on, with no hand, no cards and
// no round (BP-01); and an act's outcome is told in prose, its dice the engine's log's (BP-03), never a fold or a
// toggle of the page's own (OR-2081); a fight's dice are its log's, blow by blow.
const rat = (n: string, hp: number, name = `The ${n} rat`) => ({ id: n, name, line: 'rat', hp, maxHp: 3,
  mana: 0, maxMana: 0, statuses: [] });
const onward: Choice = { id: 'onward', label: 'Go on', tone: 'way', command: 'onward' };
const fight = (first: boolean, foes = [rat('first', 0), rat('second', 0)]) => {
  const combat = { turn: 3, actor: 'wat', actorName: 'Wat', ours: false, outcome: 'won', round: 2, order: [],
    foes, allies: [{ id: 'wat', name: 'Wat', line: 'human warrior', hp: 14,
      maxHp: 14, mana: 0, maxMana: 0, statuses: [] }],
    abilities: [], log: [], exchanges: [{ n: 0, text: 'Wat strikes the first rat.',
      detail: 'd20 15 against 11', round: 1 }], after: ['The rat-runs are quiet.'] };
  const app = { state: { frame: { combat, screen: { place: { name: 'the rat-runs' }, objectives: [], aims: [] },
    opening: [] }, fight: { seen: 0, hp: {}, first }, open: [], keyed: false, cursor: 0 },
    menu: { choices: [onward], sections: [{ id: 'onward', title: '', tone: 'way', choices: [onward] }] }, props: { query: new URLSearchParams() }, choose: () => undefined } as unknown as ReaderApp;
  return renderToStaticMarkup(createElement(FightStage.View, { app }));
};

describe('a foregone fight on the page', () => {
  it('is told by its end: who fell, what it gained and cost, and the way on, not a fight page', () => {
    const html = fight(true);
    expect(html).toContain('data-region="fight-told"');
    // The one frame's page (OR-2540, DR-531): the telling in its narrative, the way on and the blows' word in its menu.
    expect(html).toMatch(/^<article class="page-frame fight-told" id="page" data-page="fight-told"/);
    expect(html).toMatch(/data-slot="narrative"><p class="told-end">/);
    expect(html).toMatch(/data-slot="menu" data-menu="true"><p class="fight-told-foot"><button[^>]*data-act="onward"/);
    expect(html.split('<button').length - 1).toBe(html.split('data-slot="menu"')[1]!.split('<button').length - 1);
    expect(html).toMatch(/The first rat and the second rat are down\./);
    expect(html).toContain('The rat-runs are quiet.');
    expect(html).toContain('data-act="onward"');
    expect(html).not.toMatch(/class="hand|class="sides|Round 2/);
    // The blows and their dice are behind a look.
    expect(html).not.toContain('d20 15');
  });
  it('says several of a kind once, in the plural', () => {
    expect(fight(true, ['a', 'b', 'c'].map(id => rat(id, 0, 'the rat')))).toContain('>The rats are down.<');
    expect(fight(true, [rat('a', 0, 'the rat'), rat('b', 3, 'the rat')])).toContain('>The rat is down.<');
  });
  it('is a fight page where the player has chosen in it', () => {
    expect(fight(false)).not.toContain('data-region="fight-told"');
  });
});

describe('an act\'s outcome on the page', () => {
  const exchange = { lines: [{ text: 'The keeper looks past you. The boy is gone.', kind: 'telling' },
    { text: 'Haze makes the deception check (d20 14 + 2 = 16 against 11).', kind: 'roll' }], notes: [], tone: 'act' };
  it('is told in prose, with no dice and nothing of the page\'s own to open', () => {
    const html = renderToStaticMarkup(createElement(Told.Happened, { exchange } as never));
    expect(html).toContain('The boy is gone');
    expect(html).not.toContain('d20');
    expect(html).not.toMatch(/data-action="dice"|How it fell|<button|<details/);
  });
});

describe("a fight's log", () => {
  it('tells each blow with how it fell, where the telling beside it has none', async () => {
    const { FightLog } = await import('../../web/reader/fight-log');
    const exchanges = [{ n: 0, text: 'Wat strikes the first rat.', detail: 'd20 15 against 11', round: 1 }];
    const html = renderToStaticMarkup(createElement(FightLog.View, { exchanges } as never));
    expect(html).toContain('Wat strikes the first rat.');
    expect(html).toContain('<p class="dice">d20 15 against 11</p>');
    expect(renderToStaticMarkup(createElement(FightLog.Line, { exchange: exchanges[0] } as never))).not.toContain('d20');
  });
});

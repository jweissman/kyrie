import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Tiny } from '../support/tiny';
import { PageCensus } from '../support/page-census';
import { MenuTree } from '../../src/frame/menu-tree';
import { FightHand } from '../../src/frame/fight-hand';
import { EngineHost } from '../../web/engine/engine-host';
import { FightMoves } from '../../web/reader/stage/fight-moves';
import type { Frame } from '../../src/creation/protocol';
import type { PlaySession } from '../../src/session/play-session';
import type { Battle } from '../../src/battle';

// One menu style (T24-04; the owner, 12 November: led acts, a talk's questions and a fight's tiles had been three):
// every row a player chooses is the one row (ChoiceRow: the class choice-row). The act atom, the old boxed class and
// the row's height on eight pages were held; no spec drew a fight's moves or a trade's rows, so a fight's tile in a
// class of its own, carrying the act's mark, would have passed them all. Drawn here by the page's own components: a
// fight at its threshold, at the hand's first rows and at every page of every kind of move; and a storekeeper talked
// to, her one ware to buy and the turn to trade among the talk's rows, then her counter, the things sold and Back.
class Pages {
  static async fight(): Promise<Frame> {
    const t = await Tiny.start(`
      Place cellar "the cellar" is room indoors.
      Person band "the rats" at cellar { Role "rats". Species rat. Numbers 2. Level 1. Lair cellar. }
      Company party "You" of 1 at cellar.`, { party: [{ name: 'Ilse', raceId: 'human', classId: 'mage' }] });
    const posts: Frame[] = [], host = new EngineHost(m => { if (m.kind === 'frame') { posts.push(m.frame); } });
    (host as unknown as { session: PlaySession }).session = t.session;
    void host.handle({ kind: 'perform', command: 'attack(t__band)' });
    for (let i = 0; i < 200 && !(host as unknown as { turn?: { battle: Battle } }).turn; i++) {
      await new Promise(r => setTimeout(r, 0));
    }
    return posts.at(-1)!;
  }
  // The fight's page at its threshold and at the hand's first rows, then each page of each kind of move as the hand
  // draws a kind opened.
  static hand(frame: Frame): string[] {
    const hand = frame.question!.hand!, own = [FightHand.top, FightHand.threshold];
    const kinds = Object.entries(hand.levels).filter(([node]) => !own.includes(node)).flatMap(([, pages]) => pages);
    const first = { ...frame, question: { ...frame.question!, hand: { levels: hand.levels } } } as Frame;
    const idle = () => undefined;
    return [PageCensus.html(frame), PageCensus.html(first), ...kinds.map(level =>
      renderToStaticMarkup(createElement(FightMoves.Kind, { level, take: idle, go: idle, more: idle, note: () => ({}),
        room: FightHand.room, said: null })))];
  }
  static async trade(): Promise<string[]> {
    const t = await Tiny.start(`
      Place vale "the vale" is settlement.
      Place shop "the store" is room within vale indoors.
      Company party "You" of 1 at shop.
      Person levan "Levan" at shop { Role "a storekeeper". Ancestry human. Peaceable. Pronouns she.
        Sells torch for 1 coin from 6. }
      Initially Set quantity(levan, gold) to 600. Initially Assert dealsIn(levan, trade_gear).
      Goal false.`, { horizon: ['conflict', 'belongings', 'services'], pages: true,
      party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' } as never] });
    t.journey.coin(20); t.look();
    const frame = { screen: t.screen, leaf: t.leaf } as unknown as Frame;
    return [false, true].map(trading => PageCensus.html(MenuTree.framed(frame,
      { kind: 'talk', with: 't__levan', page: 0, trading })));
  }
  // The buttons of a page that a player chooses a row by: each that names an engine's row or an act.
  static chosen(html: string): { cls: string; id: string }[] {
    return [...html.matchAll(/<button\b([^>]*)>/g)].map(m => m[1]!).filter(a => /\sdata-(choice|act|control)="/.test(a))
      // What a talk is left by is a mark of the page's corner, beside the game's own, and no row (TalkAway, DR-332).
      .filter(a => !/\sdata-control="talk-away"/.test(a))
      .map(a => ({ cls: /\sclass="([^"]*)"/.exec(a)?.[1] ?? '',
        id: /\sdata-(?:choice|act)="([^"]*)"/.exec(a)?.[1] ?? `(${/\sdata-action="([^"]*)"/.exec(a)?.[1] ?? ''})` }));
  }
  static apart(html: string): string[] {
    return Pages.chosen(html).filter(b => !/(^| )choice-row( |$)/.test(b.cls)).map(b => `${b.id}: ${b.cls}`);
  }
}

describe('the one row', () => {
  it('is every move of a fight: the threshold, the hand\'s first rows, and each page of each kind of move', async () => {
    const frame = await Pages.fight(), pages = Pages.hand(frame), rows = pages.flatMap(Pages.chosen);
    expect(pages.flatMap(Pages.apart)).toEqual([]);
    // Every row the engine asks at any level of the hand is among those drawn, and each sort of them is seen.
    const asked = new Set(Object.values(frame.question!.hand!.levels).flat().flatMap(l => l.rows.map(r => r.id)));
    expect([...asked].filter(id => !rows.some(r => r.id === id))).toEqual([]);
    for (const sort of ['move main', 'move kind', 'move quiet', 'move unusable', 'quiet-row']) {
      expect(rows.some(r => r.cls.includes(sort))).toBe(true);
    }
    expect(rows.length).toBeGreaterThan(20);
  }, 20000);
  // (The way on from the talk stands in it, and no leave: OR-13285, OR-9744.)
  it('is every row of a trader: the ware bought and the turn to trade in the talk, the things sold at the counter', async () => {
    const pages = await Pages.trade(), rows = pages.flatMap(Pages.chosen);
    expect(pages.flatMap(Pages.apart)).toEqual([]);
    expect(rows.map(r => r.id)).toEqual(['t__levan/0:Buy', '(trade)', 'company/0:Search here',
      't__levan/0:Sell a torch — 1 coin', 't__levan/0:Sell a ten-foot pole — 1 coin', 't__levan/0:Sell a candle — 1 coin', '(trade-back)']);
  }, 20000);
  it('is not a tile in a class of its own, though it carries the act\'s mark', () => {
    const tile = '<div><button type="button" class="fight-tile" data-act="ability:melee">Attack</button></div>';
    expect(Pages.apart(tile)).toEqual(['ability:melee: fight-tile']);
    expect(Pages.apart(tile.replace('fight-tile', 'choice-row move'))).toEqual([]);
  });
});

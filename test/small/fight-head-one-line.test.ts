import { beforeAll, describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Tiny } from '../support/tiny';
import { EngineHost } from '../../web/engine/engine-host';
import { FightStage } from '../../web/reader/stage/fight-stage';
import { RoundsTold } from '../../src/ui/rounds-told';
import type { Frame } from '../../src/creation/protocol';
import type { PlaySession } from '../../src/session/play-session';
import type { Battle } from '../../src/battle';
import type { ReaderApp } from '../../web/reader/reader-app';

// The fight page's head made coherent (OR-8024, the owner, 8 December: "the top rail is chaos (round, location, hps,
// and then the literal text 'the fight so far' related to nothing …)"). The page as it is first drawn once engaged
// (OR-10899; its threshold is test/small/fight-threshold's), headless:
// 1. the head one line, the round and the place, the round in the engine's words, as the telling's rounds are said;
// 2. the company a block of its own beside the orders, by the one card its foes are drawn by (FightCard, OR-11336), the
//    one acting marked by a bar at its edge;
// 3. the reckoning the telling's first line, said on a phone too (Fresh), never hidden there;
// 4. the way to the whole fight on the telling's own heading, not in the head;
// 5. on a wide screen the foes the page's height at its right, and the company, the telling and the rows, whose turn on
//    them, down its left (DR-378, DR-482);
// 6. who acts this round under the head, in the field too, said as this round's.
const fight = async (): Promise<Frame> => {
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
};
const app = (frame: Frame, fight?: object) =>
  ({ state: { frame, fight }, menu: { choices: [], sections: [] } } as unknown as ReaderApp);
const page = (frame: Frame, fight?: object) =>
  renderToStaticMarkup(createElement(FightStage.Fought, { app: app(frame, fight), across: false }));
// A region of the page's markup: from the element opening with the mark to the slot's end.
const region = (html: string, mark: string): string => {
  const at = html.indexOf(mark);
  return at < 0 ? '' : html.slice(at, html.indexOf('data-slot=', at + 1) < 0 ? undefined : html.indexOf('data-slot=', at + 1));
};
const words = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const [css, cards] = ['fight.css', 'fight-card.css']
  .map(f => readFileSync(new URL(`../../web/reader/${f}`, import.meta.url), 'utf8')) as [string, string];
let frame: Frame, html: string;
beforeAll(async () => { frame = await fight(); html = page(frame); }, 20000);

describe('the fight page\'s head, one line (OR-8024)', () => {
  it('heads the page with the round and the place alone, the round in the words the telling says it in', () => {
    const combat = frame.combat!, head = words(region(html, '<p class="head-line">').split('</p>')[0]!);
    expect(combat.head).toEqual(RoundsTold.head(combat.round));
    expect(head).toBe(`${combat.head!.title} · ${frame.screen.place.name.replace(/'/g, '’')}`);
    // The telling's rounds in the same words (RoundsTold.heading), every client alike.
    for (const n of [1, 2, 7]) { expect(RoundsTold.heading(n)).toBe(RoundsTold.head(n).title); }
    // Nothing else in the header: no company, no reckoning, no control.
    const header = region(html, 'data-slot="header"');
    expect(header).not.toMatch(/data-region="(company|standing|reckoning)"|<button/);
  });
  it('draws the company in a block of its own beside the orders, each by the card a foe has, the acting marked', () => {
    expect(region(html, 'class="field')).toContain('class="side foes"');
    expect(region(html, 'class="field').split('</ul>')[0]).not.toContain('data-region="company"');
    const field = region(html, 'data-region="company"');
    for (const a of frame.combat!.allies) {
      const m = field.slice(field.indexOf(`data-fighter="${a.id}"`)).split('</li>')[0]!;
      expect(m).toMatch(/^[^>]*>\s*<span class="face/);
      expect(words(m.slice(m.indexOf('>') + 1))).toContain(a.name);
    }
    // The one acting by a bar at the card's far edge, never an underline.
    expect(cards).toContain('.fight .fighter.acting { box-shadow: inset -3px 0 0 var(--ivory); }');
    expect(cards).not.toMatch(/\.acting[^{]*\{[^}]*text-decoration: underline/);
  });
  it('tells the reckoning as the telling\'s first line, and on a phone in Fresh until the company acts', () => {
    const combat = frame.combat!;
    expect(combat.standing).toBeDefined();
    const told = region(html, 'class="beat"');
    expect(told).toMatch(/^class="beat"[^>]*>\s*<p class="began reckoning [^"]*" data-region="reckoning"/);
    expect(FightStage.unacted(combat)).toBe(true);
    const fresh = renderToStaticMarkup(createElement(FightStage.Fresh, { app: app(frame) }));
    expect(fresh).toContain('class="reckoning');
    // Never hidden on a phone: no rule hides the reckoning or the standing at any width.
    expect(css).not.toMatch(/(reckoning|standing)\s*\{[^}]*display:\s*none/);
    // Once the company has acted, the log's alone (its head), Fresh the newest lines.
    const acted = { ...frame, combat: { ...combat, exchanges: [...combat.exchanges,
      { ...combat.exchanges.at(-1)!, n: 99, actor: combat.allies[0]!.id, text: 'Ilse strikes.' }] } } as Frame;
    expect(renderToStaticMarkup(createElement(FightStage.Fresh, { app: app(acted) }))).not.toContain('reckoning');
  });
  it('puts the way to the whole fight on the telling\'s own heading, and none in the head', () => {
    const telling = region(html, 'data-region="telling"');
    expect(telling).toMatch(new RegExp('class="telling-head"><span class="telling-title">The fight</span>'
      + '<button[^>]*data-action="fight-log"[^>]*>Whole fight<'));
    expect(html.match(/data-action="fight-log"/g)).toHaveLength(1);
    expect(telling.indexOf('class="telling-head"')).toBeLessThan(telling.indexOf('class="beat"'));
  });
  // The foes are the picture of the page (DR-482, OR-12541): the right half theirs from the head to the foot, and the
  // company, what just happened and what can be done down the left, the hand's room fixed at its foot.
  it('sets the foes the page\'s height at the right on a wide screen, and the company, the telling and the hand at the left', () => {
    const wide = css.slice(css.indexOf('  :root .fight.layout-field.fight { --n: 1;'));
    const block = wide.slice(0, wide.indexOf('\n}\n'));
    expect(block).toContain('.sides > .field { grid-column: 3; grid-row: 1 / -1;');
    const rows = ['> .side.ours { grid-column: 1; grid-row: 3;', '.telling > .telling-head { grid-row: 4;',
      '.telling > .beat { grid-row: 5;', '> .turn { grid-row: 6; }', '> .moves { grid-row: 7;'];
    expect(rows.filter(r => !block.includes(r))).toEqual([]);
    expect(block).toMatch(/\.telling > :is\(\.telling-head, \.beat\) \{ grid-column: 1;/);
    expect(block).toMatch(/:is\(\.turn, \.moves\) \{ grid-column: 1;/);
    // The telling has what the hand leaves it, and draws no more than its lines fill: no panel stands empty.
    expect(block).toContain('grid-template-rows: auto auto auto auto minmax(0, 1fr) auto calc(var(--hand-h) + var(--safe-b));');
    expect(block).toMatch(/\.telling > \.beat \{ grid-row: 5; align-self: start;/);
    // Each foe's share of the height, by how many there are: one or two a little over a quarter, three at a quarter
    // each, never under a sixth or so; and a great one has the whole of it (OR-13519).
    const tall = [...block.matchAll(/fight(?::has\(\.foes[^{]*)? \{[^}]*--tall: ([\d.]+);/g)].map(m => Number(m[1]));
    expect(tall).toEqual([.28, .25, .2, .18]);
    expect(block).toContain('--great: calc(min(var(--hall), var(--frame-h) * .84)');
  });
  it('says who acts this round under the head, in the field too', () => {
    const combat = frame.combat!;
    expect(combat.layout).toBe('field');
    expect(combat.order.length).toBeGreaterThan(1);
    const header = region(html, 'data-slot="header"');
    expect(header).toMatch(/data-region="order"><span class="order-label">This round<\/span><ol class="order"/);
    expect((header.match(/<li/g) ?? []).length).toBe(combat.order.length);
    // Kept its line when the fight is over, so nothing under it moves.
    // (A fight the page has shown before it ended: one never shown is told by its end alone, FightStage.Told.)
    const over = page({ ...frame, combat: { ...combat, outcome: 'victory' } } as Frame, { first: false, seen: 0, hp: {} });
    expect(over).toMatch(/<p class="order-line" data-region="order"><\/p>/);
  });
});

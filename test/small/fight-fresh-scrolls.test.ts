import { beforeAll, describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Tiny } from '../support/tiny';
import { EngineHost } from '../../web/engine/engine-host';
import { FightStage } from '../../web/reader/stage/fight-stage';
import { Scrolled } from '../../web/reader/stage/scrolled';
import type { Frame } from '../../src/creation/protocol';
import type { PlaySession } from '../../src/session/play-session';
import type { Battle } from '../../src/battle';
import type { ReaderApp } from '../../web/reader/reader-app';

// Nothing floats over text (AGENTS.md; the lead, 8 December): on a phone a long exchange (the banshees' first round,
// five lines of Fresh at 390 by 844) had filled the turn's fixed region while the telling's heading, shrunk to no
// height above it, stood over its first lines ("The fight", "Whole fight" over "The banshee II uses Rapid Strike…").
// The decided layout: the heading keeps its height and never shrinks; Fresh's lines scroll within the turn's fixed
// region, from the company's own act (OR-10872), no line of them cut and a sign beside them where they go on; the rows
// never move; and on a wide screen the telling over the rows says so at its foot and head. The sheets' fight walk
// measures it in a browser after each blow (FightFit: no words over words); this is its cheap floor, the markup and
// the rules.
const css = readFileSync(new URL('../../web/reader/fight.css', import.meta.url), 'utf8');
const cover = readFileSync(new URL('../../web/reader/foundations.css', import.meta.url), 'utf8');
// The rules of the narrow or upright screen's blocks, run together.
const narrow = css.split('@media (max-width: 899px), (orientation: portrait) {').slice(1)
  .map(b => b.slice(0, b.indexOf('\n}'))).join('\n');
let frame: Frame;
beforeAll(async () => {
  const t = await Tiny.start(`
      Place cellar "the cellar" is room indoors.
      Person band "the rats" at cellar { Role "rats". Species rat. Numbers 3. Level 1. Lair cellar. }
      Company party "You" of 1 at cellar.`, { horizon: ['conflict'], party: [{ name: 'Ilse', raceId: 'human', classId: 'warrior' }] });
  const posts: Frame[] = [], host = new EngineHost(m => { if (m.kind === 'frame') { posts.push(m.frame); } });
  (host as unknown as { session: PlaySession }).session = t.session;
  void host.handle({ kind: 'perform', command: 'attack(t__band)' });
  for (let i = 0; i < 200 && !(host as unknown as { turn?: { battle: Battle } }).turn; i++) {
    await new Promise(r => setTimeout(r, 0));
  }
  frame = posts.at(-1)!;
}, 20000);
// The fight after a long exchange: the company has acted, then two of the other side, each at length.
const long = (): Frame => {
  const c = frame.combat!, ours = c.allies[0]!.id, foe = c.foes[0]!.id, n = c.exchanges.length;
  const said = 'The rat II uses Rapid Strike on Ilse, and it lands, for 4. The rat II’s claws miss Ilse. '
    + 'Ilse’s armour is torn open. Ilse winces, and still looks round to see who else is hurt.';
  const exchanges = [...c.exchanges,
    { n, text: 'Ilse strikes.', detail: '', round: 1, actor: ours },
    { n: n + 1, text: said, detail: '', round: 1, actor: foe },
    { n: n + 2, text: said.replace(/II/g, 'III'), detail: '', round: 1, actor: foe }];
  return { ...frame, combat: { ...c, exchanges } } as Frame;
};

describe('the newest lines in the turn\'s own room, never under the telling\'s heading', () => {
  it('draws the heading in the telling and the newest lines in the turn, over whose turn', () => {
    const app = { state: { frame: long() }, menu: { choices: [], sections: [] } } as unknown as ReaderApp;
    const html = renderToStaticMarkup(createElement(FightStage.Fought, { app, across: true }));
    const head = html.indexOf('class="telling-head"'), turn = html.indexOf('<div class="turn">');
    expect(head).toBeGreaterThan(0);
    expect(turn).toBeGreaterThan(head);
    // Fresh the turn's first child, the company's act and both answers in it, whose turn after them.
    expect(html.slice(turn)).toMatch(/^<div class="turn"><div class="fresh" aria-live="polite" data-region="fresh">/);
    const fresh = html.slice(turn, html.indexOf('<p class="now"', turn));
    expect((fresh.match(/class="told latest"/g) ?? []).length).toBe(3);
    expect(fresh.indexOf('Ilse strikes.')).toBeLessThan(fresh.indexOf('Rapid Strike'));
  });
  // The whole fight read, its newest lines are the log's alone (impatient-presser-v3-1, P17, OR-10180): said again
  // under it, a bite of the round before had read as a second account of a blow in the round that had none.
  it('says the newest lines once while the whole fight is read', () => {
    const app = { state: { frame: long() }, menu: { choices: [], sections: [] } } as unknown as ReaderApp;
    const fresh = (reading: boolean) => renderToStaticMarkup(createElement(FightStage.Fresh, { app, reading }));
    expect([(fresh(false).match(/told latest/g) ?? []).length, (fresh(true).match(/told latest/g) ?? []).length])
      .toEqual([3, 0]);
  });
  // A fight that is over, on a phone, is read from the blow that ended it (a rehearsal's report had opened at its last
  // line, how it was won and who fell scrolled away over it).
  it('is read, once the fight is over, from the blow that ended it, however much came of it (OR-12465)', () => {
    const over = long(), combat = { ...over.combat!, outcome: 'fighters', after: ['Earned 1 dream XP.'] };
    const app = { state: { frame: { ...over, combat } }, menu: { choices: [], sections: [] } } as unknown as ReaderApp;
    const told = [...renderToStaticMarkup(createElement(FightStage.Fresh, { app })).matchAll(/<p class="told[^>]*>/g)];
    expect(told.map(m => m[0].includes('data-read-from'))).toEqual([false, false, true]);
    // A column 100 tall, its words tall in all, the last blow told from a line of them.
    const was = globalThis.getComputedStyle, foot = (tall: number, from?: number) => Scrolled.foot({ clientHeight: 100,
      scrollHeight: tall, scrollTop: 0, getBoundingClientRect: () => ({ top: 0 }),
      querySelector: () => from === undefined ? null : { getBoundingClientRect: () => ({ top: from }) },
    } as unknown as HTMLElement);
    Object.assign(globalThis, { getComputedStyle: () => ({ getPropertyValue: () => '0' }) });
    try { expect([foot(300), foot(300, 60), foot(140, 60), foot(140, 0)]).toEqual([200, 58, 40, 0]); }
    finally { Object.assign(globalThis, { getComputedStyle: was }); }
    // Three ways on under it or more, the fallen give it their room on a phone.
    expect(css).toContain('.fight.layout-field.ended:has(.hand-menu > :nth-child(3)) .side.foes { --of: .12;');
  });
  it('keeps the heading\'s height, and scrolls Fresh within the turn\'s fixed region, no line of it cut', () => {
    // The heading never shrinks (the telling as tall as its heading, whatever the page lacks room for).
    expect(narrow).toContain('.fight:not(.reading) > .slot > .telling { flex-shrink: 0; }');
    // The turn a fixed region that clips, its lines at its foot; Fresh the part of it that shrinks and scrolls. 100 px
    // since OR-8306 (150 had stood half empty over the hand, which then had room for one row whole on a phone); its
    // head 4 px since OR-8749, room for the newest line whole (a blow's three lines had had 55 px, its head cut).
    expect(narrow).toMatch(new RegExp('> \\.slot > \\.turn \\{ box-sizing: border-box; height: var\\(--turn-h, 100px\\);'
      + '\\s*padding-top: 4px;\\s*flex: none; '
      + 'flex-flow: column nowrap; justify-content: flex-end;[^}]*overflow: hidden; \\}'));
    expect(narrow).toContain('.fight .turn .fresh { flex: 0 1 auto; min-height: 0; overflow-y: auto;');
    // The line that would be cut is not shown, as tall as it is (Scrolled): a fade of 8 px had gone through the middle
    // of one (OR-8019; test/fight-fit-browser measures it).
    expect(narrow).toContain('.fight .turn .fresh[data-more] { --foot: var(--cut-foot, 0px); --down: var(--sign); }');
    expect(narrow).toContain('.fight .turn .fresh[data-above] { --head: var(--cut-head, 0px); --up: var(--sign-up); }');
    // On a wide screen the telling over the rows cuts no line where it goes on: a band of its own dark, as tall as the
    // line it would cut (Scrolled.whole), and no mask, which had faded its backing with it (OR-11491, OR-10332).
    // The one cover of every column that scrolls (foundations.css).
    for (const [mark, edge] of [['more\\]::after', 'bottom'], ['above\\]::before', 'top']] as const) {
      const cut = edge === 'top' ? '--cut-head' : '--cut-foot';
      expect(cover).toMatch(new RegExp(`:is\\([^)]*\\.telling > \\.beat\\b[^{]*\\[data-${mark} \\{\\s*${edge}: [^}]*height: (?:calc\\()?var\\(${cut}, 14px\\)`));
    }
    expect(css).not.toMatch(/\.telling > \.beat\[[^{]*\{[^}]*mask-image/);
  });
});

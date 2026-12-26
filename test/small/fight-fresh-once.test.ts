import { beforeAll, describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Tiny } from '../support/tiny';
import { EngineHost } from '../../web/engine/engine-host';
import { FightStage } from '../../web/reader/stage/fight-stage';
import type { Frame } from '../../src/creation/protocol';
import type { PlaySession } from '../../src/session/play-session';
import type { Battle } from '../../src/battle';
import type { ReaderApp } from '../../web/reader/reader-app';

// Told once on a phone (OR-8004): the fight's newest lines and its end are drawn by Fresh between the foes and whose
// turn, and the log beside it (in view on a phone where one foe leaves it room) does not draw them again. What a phone
// shows (the log's lines not marked data-fresh, then Fresh's) is the log's whole telling, each line once; on a wide
// screen Fresh is not drawn and the log is whole.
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
const app = (frame: Frame) => ({ state: { frame, fight: undefined } } as unknown as ReaderApp);
// Each paragraph's words, in order: the told lines, what came after, and the reckoning's.
const said = (html: string): string[] => [...html.matchAll(/<p\b[^>]*>(.*?)<\/p>/g)]
  .map(m => m[1]!.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()).filter(Boolean);
// The log as a phone draws it: what is marked data-fresh is not drawn there (fight.css).
const unmarked = (html: string): string => html
  .replace(/<div class="aftermath"[^>]*data-fresh="true"[^>]*>.*?<\/div>/g, '')
  .replace(/<p\b[^>]*data-fresh="true"[^>]*>.*?<\/p>/g, '');
const counted = (xs: string[]) => xs.reduce((m, x) => m.set(x, (m.get(x) ?? 0) + 1), new Map<string, number>());
const phone = (frame: Frame) => {
  const log = renderToStaticMarkup(createElement(FightStage.Field, { app: app(frame), first: false }));
  const fresh = renderToStaticMarkup(createElement(FightStage.Fresh, { app: app(frame) }));
  return { whole: said(log), shown: [...said(unmarked(log)), ...said(fresh)], fresh: said(fresh) };
};
let frame: Frame;
beforeAll(async () => { frame = await fight(); }, 20000);
describe('a fight told once on a phone', () => {
  it('draws its newest lines once: in Fresh, and not again in the log', () => {
    const { whole, shown, fresh } = phone(frame);
    expect(fresh.length).toBeGreaterThan(0);
    expect(counted(shown)).toEqual(counted(whole));
  });
  it('draws its end once: how it ended and what it cost in Fresh, over the way on', () => {
    const over = { ...frame, combat: { ...frame.combat!, outcome: 'victory', after: ['The rats break and run.'],
      cost: ['Ilse unhurt'] } } as Frame;
    const { whole, shown, fresh } = phone(over);
    expect(fresh.join(' ')).toContain('The rats break and run.');
    expect(fresh.join(' ')).toContain('What it cost');
    expect(counted(shown)).toEqual(counted(whole));
    expect(shown.filter(l => l.includes('What it cost'))).toHaveLength(1);
  });
  // How the fight began, until the company first acts (OR-8772: on a phone the log is a touch away, and The Long Man's
  // thing in the floor came on in the log alone, "faster than mud should" never read at 390 by 844).
  it('draws its onset once before the company acts: in Fresh, and not again in the log', () => {
    const onset = 'The rats come up out of the drain at you.';
    const begun = { ...frame, opening: [onset], combat: { ...frame.combat!, exchanges: [] } } as Frame;
    const { whole, shown, fresh } = phone(begun);
    expect(fresh).toContain(onset);
    expect(counted(shown)).toEqual(counted(whole));
    // Over, its end is Fresh's, not how it began.
    const over = { ...begun, combat: { ...begun.combat!, outcome: 'victory', after: ['The rats break and run.'],
      cost: ['Ilse unhurt'] } } as Frame;
    expect(phone(over).fresh).not.toContain(onset);
    expect(counted(phone(over).shown)).toEqual(counted(phone(over).whole));
  });
  it('hides the marked lines from the log exactly where Fresh is drawn', () => {
    const css = readFileSync(new URL('../../web/reader/fight.css', import.meta.url), 'utf8');
    const block = css.slice(css.indexOf('@media (max-width: 899px), (orientation: portrait) {\n  .fight .turn .fresh'));
    const body = block.slice(0, block.indexOf('\n}\n'));
    expect(body).toContain('.fight .turn .fresh { display: block;');
    expect(body).toContain('.fight .beat [data-fresh] { display: none; }');
    expect(css.split('[data-fresh]')).toHaveLength(2);
  });
});

import { beforeAll, describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Tiny } from '../support/tiny';
import { EngineHost } from '../../web/engine/engine-host';
import { FightStage } from '../../web/reader/stage/fight-stage';
import { ZxSides } from '../../web/reader/spectrum/zx-sides';
import { TerminalFight } from '../../src/cli/terminal-fight';
import { BandNames } from '../../src/narrative/band-names';
import { FightNames } from '../../src/fight-names';
import type { Frame } from '../../src/creation/protocol';
import type { PlaySession } from '../../src/session/play-session';
import type { Battle } from '../../src/battle';
import type { ReaderApp } from '../../web/reader/reader-app';

// Identical foes always told apart, I, II, III (the design of 8 December, its Decided §4,
// doc/design/proposal-2026-12-08-combat.md, over the 4 December ruling that numbered them only while aiming): three
// cards had read "The banshee", the telling "The banshee and the banshee fan out round Dunstan", and a player could not
// plan to fell one before it acted. The engine names them (FightNames), so the page's cards and order, the rows that
// aim at them, the telling, the Spectrum's field and the terminal's fight all say the same; each keeps its number for
// the whole fight.
type Host = { turn?: { battle: Battle }; session: PlaySession };
let frame: Frame, battle: Battle, session: PlaySession;
beforeAll(async () => {
  const t = await Tiny.start(`
      Place cellar "the cellar" is room at 0, 0 indoors.
      Person band "the rats" at cellar { Role "rats". Species rat. Numbers 3. Level 1. Lair cellar. }
      Company party "You" of 1 at cellar.`, { party: [{ name: 'Ilse', raceId: 'human', classId: 'warrior' }] });
  const posts: Frame[] = [], host = new EngineHost(m => { if (m.kind === 'frame') { posts.push(m.frame); } });
  (host as unknown as Host).session = t.session; session = t.session;
  void host.handle({ kind: 'perform', command: 'attack(t__band)' });
  for (let i = 0; i < 200 && !(host as unknown as Host).turn; i++) { await new Promise(r => setTimeout(r, 0)); }
  frame = posts.at(-1)!; battle = (host as unknown as Host).turn!.battle;
}, 20000);
const apart = ['the rat I', 'the rat II', 'the rat III'];
const words = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

describe('identical foes, told apart', () => {
  it('names each of a band by its kind and a numeral, in the order it stood, on the engine\'s cards and order', () => {
    const c = frame.combat!;
    expect(c.foes.map(f => f.name)).toEqual(apart);
    expect(c.order.filter(n => /rat/.test(n)).sort()).toEqual([...apart].sort());
    const targets = [...new Set(c.abilities.flatMap(a => a.targets.map(t => t.name)))].filter(n => /rat/.test(n));
    expect(targets).toEqual(apart);
    // Never two said alike, nor by an arabic number, anywhere the fight is told.
    const said = [...c.log, ...c.exchanges.map(e => e.text), ...c.coming ?? []].join(' ');
    expect(said).not.toMatch(/\brat \d|\b(first|second|third) rat\b/i);
    expect(said).not.toMatch(/\bthe rat(?! I)\b/i);
  });
  it('draws them so on the page, its cards and its order ribbon', () => {
    const app = { state: { frame }, menu: { choices: [], sections: [] } } as unknown as ReaderApp;
    const html = renderToStaticMarkup(createElement(FightStage.View, { app }));
    const cards = [...html.matchAll(/<p class="n"><b>([^<]+)<\/b>/g)].map(m => m[1]!).filter(n => /rat/i.test(n));
    expect(cards).toEqual(['The rat I', 'The rat II', 'The rat III']);
    const ribbon = words(html.slice(html.indexOf('data-region="order"'), html.indexOf('</ol>')));
    for (const n of ['The rat I', 'The rat II', 'The rat III']) { expect(ribbon).toContain(n); }
  });
  it('says them so in the Spectrum\'s field and the terminal\'s fight', () => {
    expect(ZxSides.field(frame).foes.map(f => f.name)).toEqual(['THE RAT I', 'THE RAT II', 'THE RAT III']
      .map(n => expect.stringMatching(new RegExp(`^${n}$`, 'i'))));
    const printed: string[] = [], log = console.log;
    console.log = (...a: unknown[]) => { printed.push(a.join(' ')); };
    try {
      for (let i = 0; i < 6 && !battle.state.outcome; i++) { battle.step(battle.chosen()); }
      TerminalFight.told(battle, { from: 0, rounds: new Map(), called: BandNames.of(session.campaign) });
    } finally { console.log = log; }
    const text = printed.join('\n');
    expect(text).toMatch(/rat (I|II|III)\b/);
    expect(text).not.toMatch(/\brat \d/);
    expect(FightNames.state(battle, BandNames.of(session.campaign)).combatants
      .filter(f => /rat/.test(f.name)).map(f => f.name)).toEqual(apart);
  });
  it('keeps each one\'s numeral for the fight, the fallen and the fled theirs', () => {
    expect(FightNames.apart([{ id: 'a', name: 'the banshee' }, { id: 'b', name: 'the banshee' },
      { id: 'c', name: 'Dunstan' }, { id: 'd', name: 'The Banshee' }])).toEqual(new Map([['a', 'the banshee I'],
      ['b', 'the banshee II'], ['c', 'Dunstan'], ['d', 'The Banshee III']]));
    expect([1, 4, 9, 12, 14, 40].map(n => FightNames.numeral(n))).toEqual(['I', 'IV', 'IX', 'XII', 'XIV', 'XL']);
    // Blows later (the terminal's spec stepped the fight on), each still called as its card first was.
    const now = FightNames.of(battle, BandNames.of(session.campaign));
    expect(frame.combat!.foes.map(f => now.get(f.id))).toEqual(apart);
  });
});

import { beforeAll, describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Tiny } from '../support/tiny';
import { EngineHost } from '../../web/engine/engine-host';
import { FightStage } from '../../web/reader/stage/fight-stage';
import { FightHand } from '../../src/frame/fight-hand';
import { FightThreshold } from '../../src/presentation/fight-threshold';
import type { Frame } from '../../src/creation/protocol';
import type { CombatScreen } from '../../src/presentation/screen-types';
import type { PlaySession } from '../../src/session/play-session';
import type { Battle } from '../../src/battle';
import type { ReaderApp } from '../../web/reader/reader-app';

// A fight's threshold (OR-10899; the owner, 28 December, DR-378: "the right menu action list becomes very simple:
// Engage vs Flee", with "a simple description of the belligerent party as well as a listing of your characters as they
// would be seen in combat"): the engine's own question, asked until one of the company has acted, and its page.
const move = (id: string) => ({ id, label: id, tone: 'ability' as const, command: id });
const section = (id: string, ids: string[]) => ({ id, title: id, tone: 'ability' as const, glyph: '', choices: ids.map(move) });
const hand = (at: boolean, away: string[], words: string[] = []) => FightHand.of([section('strike', ['strike']),
  section('away', away), section('words', words), section('spells', ['s1', 's2'])], at);
const rows = (h: ReturnType<typeof hand>, level: string) => h.levels[level]?.[0]?.rows.map(r => r.id);
const fight = async (): Promise<Frame> => {
  const t = await Tiny.start(`
      Place cellar "the cellar" is room at 0, 0 indoors.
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
let frame: Frame;
beforeAll(async () => { frame = await fight(); }, 20000);

describe('a fight\'s threshold', () => {
  it('asks two things, Engage and the way out, and a third only where the foes would hear a call to yield', () => {
    expect([hand(true, ['ability:flee']).opens, rows(hand(true, ['ability:flee']), FightHand.threshold)])
      .toEqual([FightHand.threshold, [FightHand.engage, 'ability:flee']]);
    expect(rows(hand(true, ['ability:flee'], ['words:yield']), FightHand.threshold))
      .toEqual([FightHand.engage, 'ability:flee', 'words:yield']);
    // Engage turns to the hand's own first rows, which are what they were.
    const h = hand(true, ['ability:flee']);
    expect(h.levels[FightHand.threshold]![0]!.to[FightHand.engage]).toBe(FightHand.top);
    expect(rows(h, FightHand.top)).toEqual(rows(hand(false, ['ability:flee']), FightHand.top));
  });
  it('is not asked once one has acted, nor where there is no way out to choose', () => {
    expect([hand(false, ['ability:flee']).opens, hand(true, []).opens]).toEqual([undefined, undefined]);
    const c = frame.combat!, struck = { ...c, exchanges: [{ n: 0, actor: c.allies[0]!.id, text: '' }] } as unknown as CombatScreen;
    const waited = { ...c, exchanges: [{ n: 0, actor: c.foes[0]!.id, text: '' }] } as unknown as CombatScreen;
    expect([FightThreshold.of(struck), FightThreshold.of({ ...c, outcome: 'victory' } as CombatScreen)]).toEqual([undefined, undefined]);
    // A foe quicker than all of them has struck first: it is still theirs to engage or to flee.
    expect(FightThreshold.of(waited)?.against).toBeTruthy();
  });
  it('says who stands there in one sentence, those alike counted', () => {
    expect(FightThreshold.against(['banshee', 'banshee', 'banshee'])).toBe('Three banshees stand against you.');
    expect(FightThreshold.against(['the hobgoblin chief', 'a hobgoblin', 'a hobgoblin']))
      .toBe('The hobgoblin chief and two hobgoblins stand against you.');
    expect(FightThreshold.against(['the boar'])).toBe('The boar stands against you.');
  });
  it('is drawn as a page of the place: who stands there, the company, two rows, and none of the fight\'s own', () => {
    const sections = frame.question?.fight?.sections ?? [], app = { state: { frame }, menu: { sections } };
    const html = renderToStaticMarkup(createElement(FightStage.View, { app: app as unknown as ReaderApp }));
    expect(frame.combat!.threshold?.against).toBe('Two rats stand against you.');
    expect([html.includes('Two rats stand against you.'), html.includes('Ilse'), html.includes('data-action="engage"')])
      .toEqual([true, true, true]);
    expect([html.includes('data-action="attack"'), html.includes('class="foes'), /class="[^"]*\bacross\b/.test(html)])
      .toEqual([false, false, false]);
  });
});

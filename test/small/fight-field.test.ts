import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Tiny } from '../support/tiny';
import { EngineHost } from '../../web/engine/engine-host';
import { FightCard } from '../../web/reader/stage/fight-card';
import { FightStage } from '../../web/reader/stage/fight-stage';
import { RoundsTold } from '../../src/ui/rounds-told';
import type { Frame } from '../../src/creation/protocol';
import type { PlaySession } from '../../src/session/play-session';
import type { Battle } from '../../src/battle';
import type { ReaderApp } from '../../web/reader/reader-app';

// The fight laid out as the Spectrum lays it out (the owner, 30 November: "Combat is more satisfying on the zx; we
// should think about why that is and how to add the same simplifications/elements to mono"). The engine says so
// (CombatScreen.layout 'field'), every client alike, and the page draws it: the company beside its orders, each by the
// one card (FightCard), the one acting marked; the telling one log in the Spectrum's grammar (RoundsTold), the
// reckoning whole; a heavy blow the company took shaking the field once, by the engine's own word for it (struck,
// heavy).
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
describe('the fight laid out as a field', () => {
  it('is the engine\'s word, and the page draws the company by its cards and the rounds as one log', async () => {
    const f = await fight(), combat = f.combat!;
    expect(combat.layout).toBe('field');
    const cards = renderToStaticMarkup(createElement(FightCard.Side, { fighters: combat.allies }));
    for (const a of combat.allies) { expect(cards).toContain(`data-fighter="${a.id}"`); }
    expect(cards).not.toContain(' of ');
    const app = { state: { frame: f, fight: undefined } } as unknown as ReaderApp;
    const told = renderToStaticMarkup(createElement(FightStage.Field, { app, first: true }));
    const lines = RoundsTold.lines(combat.exchanges, new Set(combat.allies.map(a => a.id)));
    expect(lines.length).toBeGreaterThan(0);
    // Each line of the rounds, in the one grammar both clients tell them in, the newest marked as the Spectrum's are.
    expect((told.match(/class="told /g) ?? []).length).toBe(lines.length);
    expect(told).toContain('class="told latest"');
  }, 20000);
  it('shakes the field once for a heavy blow the company took, keyed by that blow, and for nothing else', () => {
    const allies = [{ id: 'a' }], at = (struck: { id: string; heavy?: boolean }[]) =>
      FightStage.shaken({ turn: 3, allies, exchanges: [{ n: 4, struck }] });
    expect(at([{ id: 'a', heavy: true }])).toBe('shake:3:4');
    expect(at([{ id: 'a' }])).toBeUndefined();
    expect(at([{ id: 'foe', heavy: true }])).toBeUndefined();
  });
});

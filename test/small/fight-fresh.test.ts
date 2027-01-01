import { describe, expect, it } from 'bun:test';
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

// What just happened, where a phone's eye is (OR-7160): what is new of the engine's own telling, and once the
// fight is over how it ended and what it cost, drawn between the foes and whose turn (FightStage.Fresh); the same
// lines as the log's, nothing new said.
const fight = async (): Promise<Frame> => {
  const t = await Tiny.start(`
      Place cellar "the cellar" is room indoors.
      Person band "the rats" at cellar { Role "rats". Species rat. Numbers 2. Level 1. Lair cellar. }
      Company party "You" of 1 at cellar.`, { horizon: ['conflict'], party: [{ name: 'Ilse', raceId: 'human', classId: 'mage' }] });
  const posts: Frame[] = [], host = new EngineHost(m => { if (m.kind === 'frame') { posts.push(m.frame); } });
  (host as unknown as { session: PlaySession }).session = t.session;
  void host.handle({ kind: 'perform', command: 'attack(t__band)' });
  for (let i = 0; i < 200 && !(host as unknown as { turn?: { battle: Battle } }).turn; i++) {
    await new Promise(r => setTimeout(r, 0));
  }
  return posts.at(-1)!;
};
const drawn = (frame: Frame) => renderToStaticMarkup(createElement(FightStage.Fresh,
  { app: { state: { frame, fight: undefined } } as unknown as ReaderApp }));
describe('what just happened, on a phone', () => {
  it('is what is new of the telling, as the log tells it', async () => {
    const f = await fight(), combat = f.combat!;
    const latest = RoundsTold.lines(combat.exchanges, new Set(combat.allies.map(a => a.id)))
      .filter(l => l.kind === 'latest');
    const html = drawn(f);
    expect(latest.length).toBeGreaterThan(0);
    expect((html.match(/class="told latest"/g) ?? []).length).toBe(latest.length);
    expect(html).toContain('aria-live="polite"');
    expect(html).not.toContain('<button');
  }, 20000);
  it('says how the fight ended and what it cost once it is over', async () => {
    const f = await fight();
    const over = { ...f, combat: { ...f.combat!, outcome: 'victory', after: ['The rats break and run.'],
      cost: ['Ilse unhurt'] } } as Frame;
    const html = drawn(over);
    expect(html).toContain('The rats break and run.');
    expect(html).toContain('What it cost</span> Ilse unhurt');
  }, 20000);
});

import { describe, expect, it, spyOn } from 'bun:test';
import { Tiny } from '../support/tiny';
import { EngineHost } from '../../web/engine/engine-host';
import { DangerSense } from '../../src/presentation/danger-sense';
import type { Frame } from '../../src/creation/protocol';
import type { PlaySession } from '../../src/session/play-session';
import type { Battle } from '../../src/battle';

// A blow answered at once (OR-1351): the frame that answers it is sent with the fight's standing as it is known (a blow
// ago, where it has moved), never with its trials played out between the blow and the frame (some 85 ms of them had
// made a blow's p95 355 ms in a1's rats: scripts/performance/fight-engine.ts); they are played after the frame has
// gone, and the frame sent again where the standing moved. The property is of any act that leaves the fight going: a
// warrior's turn waited out among six rats, over three seeds (their guard, till its barrier took every bite of that
// round and the standing never moved, OR-11181; a lone mage's guard among four had been read, and on dice keyed by
// who draws them, OR-6302, the rats' turns after it ended the fight before any frame of it could answer).
// Who stands in the fight and how hurt: what its standing is reckoned from.
const standingOf = (b: Battle) => b.state.combatants.map(f => `${f.id}:${f.hp}`).join(' ');
let moved = 0;
describe('a blow in a fight', () => {
  it.each(['tiny', 'tiny2', 'tiny3'])('is answered before its standing is reckoned, and the standing sent after (%s)', async seed => {
    const t = await Tiny.start(`
      Place cellar "the cellar" is room at 0, 0 indoors.
      Person rats "the rats" at cellar { Role "rats, fat and bold". Species rat. Numbers 6. Level 1. Lair cellar. }
      Company party "You" of 1 at cellar.`, { party: [{ name: 'Ilse', raceId: 'human', classId: 'warrior' }], seed });
    const posts: { frame: Frame; reckoned: number }[] = [], reckon = spyOn(DangerSense, 'of');
    const host = new EngineHost(m => { if (m.kind === 'frame') { posts.push({ frame: m.frame, reckoned: reckon.mock.calls.length }); } });
    (host as unknown as { session: PlaySession }).session = t.session;
    try {
      void host.handle({ kind: 'perform', command: 'attack(t__rats)' });
      const turn = () => (host as unknown as { turn?: { battle: Battle } }).turn;
      for (let i = 0; i < 200 && !turn(); i++) { await new Promise(r => setTimeout(r, 0)); }
      const b = turn()!.battle, blow = b.legalCommands().find(c => c.actor === b.state.actor
        && c.ability === 'wait')!;
      const before = posts.length, calls = reckon.mock.calls.length, standing = standingOf(b);
      await host.handle({ kind: 'fight', choice: `${blow.ability}>${blow.target}` });
      for (let i = 0; i < 200 && posts.length === before; i++) { await Promise.resolve(); }
      const answer = posts[before]!;
      expect([!!answer.frame.combat, !answer.frame.combat?.outcome]).toEqual([true, true]);
      expect(answer.reckoned).toBe(calls);
      for (let i = 0; i < 50 && reckon.mock.calls.length === calls; i++) { await new Promise(r => setTimeout(r, 1)); }
      // Reckoned again after, where the standing moved (someone hurt); where nothing moved, it is the one known.
      if (standingOf(b) !== standing) { moved++; expect(reckon.mock.calls.length).toBeGreaterThan(calls); }
    } finally { reckon.mockRestore(); }
  });
  it('was read where the standing moved, once at least', () => { expect(moved).toBeGreaterThan(0); });
  // The fight's opening too (OR-9214, the owner's crystal ball: an attack answered after six seconds, the engine's part
  // under 150 ms): its moment was reckoned in full before the attack's first frame, as no blow is; now the frame goes
  // first with what is known, and the moment is reckoned after it, the frame sent again.
  it('opens before its moment is reckoned, the moment sent after', async () => {
    const t = await Tiny.start(`
      Place cellar "the cellar" is room at 0, 0 indoors.
      Person rats "the rats" at cellar { Role "rats, fat and bold". Species rat. Numbers 6. Level 1. Lair cellar. }
      Company party "You" of 1 at cellar.`, { party: [{ name: 'Ilse', raceId: 'human', classId: 'warrior' }], seed: 'tiny' });
    const posts: { frame: Frame; reckoned: number }[] = [], reckon = spyOn(DangerSense, 'of');
    const host = new EngineHost(m => { if (m.kind === 'frame') { posts.push({ frame: m.frame, reckoned: reckon.mock.calls.length }); } });
    (host as unknown as { session: PlaySession }).session = t.session;
    try {
      void host.handle({ kind: 'perform', command: 'attack(t__rats)' });
      for (let i = 0; i < 200 && !posts.some(p => p.frame.combat); i++) { await new Promise(r => setTimeout(r, 0)); }
      expect(posts.find(p => p.frame.combat)?.reckoned).toBe(0);
      for (let i = 0; i < 100 && !reckon.mock.calls.length; i++) { await new Promise(r => setTimeout(r, 1)); }
      expect(reckon.mock.calls.length).toBeGreaterThan(0);
    } finally { reckon.mockRestore(); }
  });
});

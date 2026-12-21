import { describe, expect, it } from 'bun:test';
import type { Message } from '../../src/creation/protocol';
import { Tiny } from '../support/tiny';
import { EngineGuard } from '../../web/engine/engine-guard';
import type { PlaySession } from '../../src/session/play-session';
import type { OracleDecision } from '../../src/presentation/oracle';

// An act timed to the frame that answers it (OR-9214): an attack opens a fight, and its request stays open until the
// fight is over, so the crystal ball had timed the attack as the whole fight, the player's thinking included (the
// owner's "6576 ms attack", the engine's part under 150 ms). Here the fight is held open as a player would, and the
// attack's time is its opening's.
describe('the crystal ball\'s time for an act that opens a fight', () => {
  it('is to its first frame, not to the fight\'s end', async () => {
    const t = await Tiny.start(`
      Place cellar "the cellar" is room at 0, 0 indoors.
      Person rats "the rats" at cellar { Role "rats, fat and bold". Species rat. Numbers 2. Level 1. Lair cellar. }
      Company party "You" of 1 at cellar.`, { party: [{ name: 'Ilse', raceId: 'human', classId: 'warrior' }], seed: 'tiny', horizon: ['inhabitants'] });
    let framed = 0, opening: Extract<Message, { kind: 'frame' }> | undefined;
    const guard = new EngineGuard(m => { if (m.kind === 'frame') { framed++; opening ??= m; } });
    (guard as unknown as { session: PlaySession }).session = t.session;
    const attack = guard.handle({ kind: 'perform', command: 'attack(t__rats)' });
    for (let i = 0; i < 300 && !framed; i++) { await new Promise(r => setTimeout(r, 1)); }
    // The player thinks for a while, then fights it through.
    const thinking = 400;
    await new Promise(r => setTimeout(r, thinking));
    // A long fight can send more than 64 updates before the command returns.
    // Re-send the same frame so this does not depend on the number of combat rounds.
    expect(opening).toBeDefined();
    const host = guard as unknown as { post: (message: Message) => void };
    for (let i = 0; i < 65; i++) { host.post(opening!); }
    await guard.handle({ kind: 'fight', through: true }).catch(() => undefined);
    await attack;
    const decisions = (guard as unknown as { timings: { decisions: OracleDecision[] } }).timings.decisions;
    const timed = decisions.find(d => d.act === 'attack(t__rats)');
    expect([!!timed, (timed?.ms ?? Infinity) < thinking]).toEqual([true, true]);
    expect(timed?.parts).toEqual(opening?.frame.timing);
  });
});

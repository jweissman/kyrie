import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { EngineHost } from '../../web/engine/engine-host';
import type { Frame } from '../../src/creation/protocol';
import type { PlaySession } from '../../src/session/play-session';

// A fight that is over stays over (the owner's play on the Spectrum, 29 November: it "looped back into a fight that
// was over"). The ended fight is held on the frame that ended it, until the player goes on; the engine had kept that
// frame as the last told and told it again for a command of the focus alone (turning to someone, going on at the
// place), so that the fight's page came back after it had been left. The engine's, for every client.
const cellar = `
  Place cellar "the cellar" is room at 0, 0 indoors.
  Person rats "the rats" at cellar { Role "rats, fat and bold". Species rat. Numbers 2. Level 1. Lair cellar. }
  Company party "You" of 1 at cellar.`;
describe('a fight that is over', () => {
  it('is held on the frame that ended it, and not told again by a command of the focus', async () => {
    const t = await Tiny.start(cellar, { party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior', level: 3 }] });
    const host = new EngineHost(() => undefined);
    (host as unknown as { session: PlaySession }).session = t.session;
    const done = host.handle({ kind: 'perform', command: 'attack(t__rats)' }) as Promise<Frame>;
    let over = false;
    void done.then(() => { over = true; });
    const turn = () => (host as unknown as { turn?: unknown }).turn;
    for (let i = 0; i < 400 && !turn() && !over; i++) { await new Promise(r => setTimeout(r, 0)); }
    // Pressed on to its end by the company's own tactics.
    if (turn()) { void host.handle({ kind: 'fight', through: true }); }
    const frame = await done;
    expect(frame.combat?.outcome).toBeTruthy();
    const again = await host.handle({ kind: 'perform', command: 'focus:place' }) as Frame;
    expect(again.combat).toBeUndefined();
  });
});

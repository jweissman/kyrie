import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Walked } from '../support/walked';
import { EngineHost } from '../../web/engine/engine-host';
import type { Frame } from '../../src/creation/protocol';
import type { PlaySession } from '../../src/session/play-session';

// A walker that meets a fight (OR-7735): the host's perform waits on the page through a fight, a turn at a time, and
// the walkers (GoldFollower, the ahead walk, the contested opening's pin) sent nothing and waited forever.
// Walked.fought answers each of the company's turns with its own tactics, as a player who lets them fight on
// would; an act that never settles fails the walk, saying which. A fragment cellar and its rats.
const cellar = `
  Place cellar "the cellar" is room indoors.
  Person rats "the rats" at cellar { Role "rats, fat and bold". Species rat. Numbers 2. Level 1. Lair cellar. }
  Company party "You" of 1 at cellar.`;
const hosted = async () => {
  const t = await Tiny.start(cellar, { horizon: ['conflict'], party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior', level: 3 }] });
  const host = new EngineHost(() => undefined);
  (host as unknown as { session: PlaySession }).session = t.session;
  return host;
};
describe('a walker that meets a fight', () => {
  it('fights it through by the company\'s tactics and returns, never hanging', async () => {
    const f: Frame = await Walked.fought(await hosted(), 'attack(t__rats)');
    expect(f.combat?.outcome).toBeTruthy();
  }, 5000);
  it('fails at once, saying which act, where the fight outlasts its answers', async () => {
    await expect(Walked.fought(await hosted(), 'attack(t__rats)', 0))
      .rejects.toThrow(/never settled.*attack\(t__rats\)/);
  }, 5000);
});

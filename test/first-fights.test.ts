import { beforeAll, describe, expect, it } from 'bun:test';
import { FirstFights, type Walked } from './support/first-fights';

// The first fights of the reference loop, consequential (OR-8129, as the lead ruled it on 21 December for M22-beta's
// played quality, BRIEF §11.4: "a fight costs something that matters after it, and its outcome changes what the next
// steps offer, never a trivial skirmish whose only trace is experience"). The first two fights of a life on the
// reference seed s0 and on s4, each played by the gold-follower and by the careful player (test/support/first-fights).
// Read 21 December: each of the eight leaves a hurt, a use spent, a thing won, a band routed or the board's bounty.
// Since 28 December the first of each life is whatever holds the founder's vault under the village's church (DR-510):
// beaten on s0 without a scratch, it leaves the way to the vault, and the silver there, open.
// Not yet held: blood drawn (five of the eight draw none from warriors in mail: OR-10326), and the dark
// vessel the dead of the mound leave standing on s0, broken in one blow for 165 experience and nothing else of its own
// (OR-9343). About forty seconds, four lives: CI's suite and the night's, never the push lane's ten seconds.
const walks: Walked[] = [];
beforeAll(async () => {
  for (const seed of ['s0', 's4']) {
    for (const player of ['gold', 'careful'] as const) { walks.push(await FirstFights.walk(seed, player)); }
  }
}, 300_000);
describe('the first fights of the reference loop', () => {
  it('are two in every life, and each leaves something the world keeps beyond the experience it gave', () => {
    for (const w of walks) {
      // Or one, where the second band met was talked round (s4's gold-follower: the crossing's goblins).
      expect([w.seed, w.player, Math.min(2, w.fights.length + w.talked), w.fights.length > 0])
        .toEqual([w.seed, w.player, 2, true]);
      for (const f of w.fights) {
        expect([w.seed, w.player, f.command, f.traces.length > 0]).toEqual([w.seed, w.player, f.command, true]);
      }
      // A blow taken is kept: a Second Wind once until a rest, as the SRD has it (OR-9341).
      expect([w.seed, w.player, FirstFights.winded(w.history) <= 1]).toEqual([w.seed, w.player, true]);
    }
  });
});

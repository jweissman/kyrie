import { beforeAll, describe, expect, it } from 'bun:test';
import { FirstFights, type Walked } from './support/first-fights';

// The first fights of the reference loop, consequential (OR-8129, as the lead ruled it on 21 December for M22-beta's
// played quality, BRIEF §11.4: "a fight costs something that matters after it, and its outcome changes what the next
// steps offer, never a trivial skirmish whose only trace is experience"). The first two fights of a life on the
// reference seed s0 and on s4, each played by the gold-follower and by the careful player (test/support/first-fights).
// Read 21 December: each of the eight leaves a hurt, a use spent, a thing won, a band routed or the board's bounty.
// Held since 21 December (OR-9341): a blow taken is kept into the next fight. A lone warrior on s0 had healed herself
// with her Second Wind four times in one fight (Orsino's, back with every turn's cooldown); it is now the SRD 5.1's,
// once until a rest, and the first fights' blows are carried into the second. Not yet held: blood drawn (five of the
// eight draw none from warriors in mail: OR-8129), and the dark vessel the dead of the mound leave standing on s0,
// broken in one blow for 165 experience and nothing else of its own (OR-9343). About forty seconds, four lives: CI's
// suite and the night's, never the push lane's ten seconds.
const walks: Walked[] = [];
beforeAll(async () => {
  for (const seed of ['s0', 's4']) {
    for (const player of ['gold', 'careful'] as const) { walks.push(await FirstFights.walk(seed, player)); }
  }
}, 300_000);
describe('the first fights of the reference loop', () => {
  it('are two in every life, and each leaves something the world keeps beyond the experience it gave', () => {
    for (const w of walks) {
      expect([w.seed, w.player, w.fights.length]).toEqual([w.seed, w.player, 2]);
      for (const f of w.fights) {
        expect([w.seed, w.player, f.command, f.traces.length > 0]).toEqual([w.seed, w.player, f.command, true]);
      }
    }
  });
  it('keep a blow taken: no one winds twice between rests, and a hurt of the first fight is carried into the second', () => {
    // Read before (Orsino's Second Wind): five winds between rests (s4, the gold-follower), and none of the four lives
    // kept a hurt of the first fight through the second; after, one, and s0's gold-follower keeps hers (9, then 6).
    expect(Math.max(...walks.map(w => FirstFights.winded(w.history)))).toBe(1);
    expect(walks.flatMap(w => FirstFights.carried(w).map(id => `${w.seed} ${w.player} ${id}`)).length)
      .toBeGreaterThan(0);
  });
});

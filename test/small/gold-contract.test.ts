import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { GoldRounds } from '../support/gold-rounds';
import type { Glance } from '../../src/presentation/glance-types';

// The gold's contract at every turn (OR-8752), as the twenty lives and owner10 hold it (test/gold-rounds): with an aim
// followed, a witnessed gold step, a grave but led step, or a stated frontier, exactly one. Here its reader is shown to
// see each way of breaking it, on a glance taken whole and then broken by hand.
const country = `
  Place town "Hythe" is settlement. Place green "the green" is room within town at 0, 0 outdoors.
  Place track "the track" is room at 1, 0 outdoors.
  Place far "the far tower" is site. Place far_door "the tower foot" is room within far at 2, 0 outdoors.
  Passage p1 "the lane" is path between green and track. Passage p2 "the old road" is path between track and far_door.
  Company party "You" of 1 at green.
  Entity hoard_found: fact "The tower's hoard is under its floor.". Initially Assert established(hoard_found).
  Objective tower when not knows(party, hoard_found) toward far "Find what is hidden in the far tower.".`;
describe('the gold\'s contract', () => {
  it('holds on a glance with an aim followed, and is broken by each way out of it', async () => {
    const t = (await Tiny.start(country, { horizon: ['inhabitants'] })).follow('tower'), g = t.glance;
    const breach = (x: Glance) => GoldRounds.breach(t.campaign, x, t.screen);
    expect(g.continuance?.kind).toBeDefined();
    expect(breach(g)).toBeUndefined();
    const witness = g.acts[0]!.choice, plain = g.acts.map(a => ({ ...a, continues: undefined }));
    expect(breach({ ...g, continuance: undefined })).toMatch(/followed, and no step/);
    expect(breach({ ...g, continuance: { kind: 'gilded', witness: 'nowhere' } })).toMatch(/not drawn/);
    expect(breach({ ...g, acts: plain, continuance: { kind: 'gilded', witness } })).toMatch(/gold none/);
    expect(breach({ ...g, acts: plain.map(a => ({ ...a, continues: true })), continuance: { kind: 'led', witness } }))
      .toMatch(/led by .* gold/);
    expect(breach({ ...g, acts: plain, continuance: { kind: 'led', witness } })).toBeUndefined();
    expect(breach({ ...g, continuance: { kind: 'frontier', said: ' ' } })).toMatch(/says nothing/);
  });
  // And over turns (OR-8840): a frontier standing a long run while nothing done changes the story is a stall.
  it('is broken by a frontier that stands a long run of turns, the story unmoved', () => {
    const n = GoldRounds.stall, said = 'The road-grant: it wants lore, and the company has none of it.';
    expect(GoldRounds.stalls(Array<string>(n).fill(said), Array<number>(n).fill(3))).toEqual([
      `move ${n - 1}: a frontier stood ${n} turns, the story unmoved: ${said}`]);
    // One short of it; the story moved within it; another frontier, or a step, between.
    expect(GoldRounds.stalls(Array<string>(n - 1).fill(said), Array<number>(n - 1).fill(3))).toEqual([]);
    expect(GoldRounds.stalls(Array<string>(n).fill(said), Array.from({ length: n }, (_, i) => i < n / 2 ? 3 : 4)))
      .toEqual([]);
    const broken = [...Array<string>(n / 2).fill(said), undefined, ...Array<string>(n / 2).fill(said)];
    expect(GoldRounds.stalls(broken, Array<number>(n + 1).fill(3))).toEqual([]);
  });
});

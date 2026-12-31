import { expect } from 'bun:test';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { PendingPlacements } from '../../src/campaign/pending-placements';
import { DrawnWorld } from '../../src/composition/drawn-world';
import { PlaySession } from '../../src/session/play-session';
import { Creation } from '../../web/engine/creation';
import { LazyProof } from './lazy-proof';
import { Played } from './played';

// s0 begun eagerly and lazily (PendingPlacements, lazy-provinces.md's proof on a world): the lazy life installs none
// of the first country's placements its scenarios let wait (the factors, the players, the brood, the tower, the
// arcology, the howe, the keep, the fellowship and the road to the abbey, their words anchored by OR-1821, all two
// hexes or more from the first inn; the walk, which eats at the inns of four towns wherever the company is, waits only
// to its day, where the first frame is waited for, and is installed here: OR-13906; the circus, the den and the drover,
// marked too, are near enough or imported, and installed), each of them fit to wait (PendingPlacements.unfit: no one of
// theirs acting on goals that ask after the company, no pressure, nothing said wherever the company is); two hundred
// hours in the first town are
// the same to the company in both lives, step by step; and at 0, 30, 100 and 200 hours each held back, taken up then
// in a copy of the lazy life, holds what the world installed whole holds, caught up through the watches it waited, its
// people by their planner (CampaignTick.caughtUp, OR-1822: the brood's Garth has burnt the hollow out by the hundredth
// hour, and the howe's levy is dead after its raid by the two hundredth). Two s0 starts and their walk:
// the week's (test/more-countries). Each night test/lazy-placements holds the same of a small world, and
// test/held-answers that nothing in the library that may wait is asked for unseen.
export class LazyS0 {
  private static readonly marks = [0, 30, 100, 200];
  private static start(lazy: boolean): Promise<PlaySession> {
    const party = [{ name: 'Wenna', raceId: 'human', classId: 'warrior', rolled: Creation.rolled('s0', 'warrior') }];
    return DrawnWorld.start('s0', { party, origin: 'wanderer', ...lazy ? { lazy: true } : {} }, NodeBundleSource.shared);
  }
  // Each held back taken up in a copy of the lazy life (so that the life goes on holding them), against the eager.
  private static async taken(eager: PlaySession, lazy: PlaySession, hours: number) {
    const copy = PlaySession.resume(lazy.checkpoint());
    for (const p of [...PendingPlacements.held(copy.campaign)]) {
      const ids = p.requests.map(r => r.id);
      await PendingPlacements.needed(copy.campaign, ids, NodeBundleSource.shared);
      expect([hours, p.id, LazyProof.owned(copy.campaign, ids)])
        .toEqual([hours, p.id, LazyProof.owned(eager.campaign, ids)]);
    }
    expect(PendingPlacements.held(copy.campaign)).toEqual([]);
  }
  static async held(): Promise<void> {
    const eager = await this.start(false), lazy = await this.start(true);
    const held = PendingPlacements.held(lazy.campaign).map(p => p.id);
    // Those who tell of the raiders in the inns further on wait too, however many inns the world drew them in.
    const teller = /^raidersWord\d+Teller\d+$/, tellers = held.filter(id => teller.test(id));
    expect(held.filter(id => !teller.test(id))).toEqual(['factors', 'players', 'broodhollow', 'unquiettower',
      'arcology', 'boundhowe', 'silentlord', 'fellowship', 'greatabbey']);
    expect(tellers).toEqual(eager.campaign.installed.filter(id => teller.test(id)));
    expect(tellers.length).toBeGreaterThan(0);
    expect(lazy.campaign.installed.filter(id => LazyProof.pending(lazy.campaign).includes(id))).toEqual([]);
    for (const p of PendingPlacements.held(lazy.campaign)) {
      expect([p.id, PendingPlacements.unfit(eager.campaign, p.requests.map(r => r.id))]).toEqual([p.id, []]);
    }
    expect(LazyProof.seen(lazy)).toEqual(LazyProof.seen(eager));
    for (let h = 0; h <= this.marks.at(-1)!; h++) {
      if (this.marks.includes(h)) { await this.taken(eager, lazy, h); }
      if (h === this.marks.at(-1)) { break; }
      const a = await Played.perform(eager, 'wait_hour(party)'), b = await Played.perform(lazy, 'wait_hour(party)');
      expect([h, LazyProof.seen(lazy, b)]).toEqual([h, LazyProof.seen(eager, a)]);
    }
    expect(PendingPlacements.held(lazy.campaign).map(p => p.id)).toEqual(held);
  }
}

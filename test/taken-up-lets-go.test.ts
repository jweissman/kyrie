import { describe, expect, it } from 'bun:test';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { PendingPlacements } from '../src/campaign/pending-placements';
import { PlaySession } from '../src/session/play-session';
import { Runner } from '../src/cli/runner';
import { PlayerView } from '../src/presentation/player-view';
import { EngineTakeUp } from '../web/engine/engine-take-up';
import { Played } from './support/played';

// A placement taken up between turns lets go of the world before it (OR-9569). Taking one up joins the world to a new
// module; what a turn kept of the world it was told from (the runner's reading of it, the chronicle kept by the world
// it was read of) had held that world, and with it its whole module and everything kept by the module, until the
// next turn: on the golden walk, the howe, the arcology and the price taken up at turn 13 had kept 20 MB more than the
// same taken up at the start, all of it let go a turn later. The cheapest rung: Lowmouth and Farholm's held fever,
// bell and fold (test/lazy-placements), a turn told, then taken up, and the world and module before collected.
const root = 'test/fixtures/lazy-placements', source = NodeBundleSource.shared;
class Late {
  static async session(): Promise<PlaySession> {
    const s = await PlaySession.start(`${root}/world.campaign.json`, 'lazy', source, { lazy: true });
    return s.extend({ expand: c => PendingPlacements.nearing(c, source),
      due: (c, toward) => PendingPlacements.due(c, toward),
      takeUp: (c, ids, stop) => PendingPlacements.takeUp(c, ids, source, stop) });
  }
  // The world and module the turn was told from, held weakly (made here, so that no frame of the spec holds them).
  static before(s: PlaySession): { world: WeakRef<object>; module: WeakRef<object> } {
    return { world: new WeakRef(s.campaign.world), module: new WeakRef(s.campaign.module) };
  }
  static async collected(): Promise<void> {
    for (let i = 0; i < 3; i++) { await new Promise(r => setTimeout(r, 0)); Bun.gc(true); }
  }
}
describe('a placement taken up between turns', () => {
  it('lets go of the world before it, and the module that world was of', async () => {
    const s = await Late.session(), r = new Runner(s);
    r.said();
    PlayerView.chronicle(s.campaign);
    const held = PendingPlacements.held(s.campaign).map(p => p.id), was = Late.before(s);
    expect(held.length).toBeGreaterThan(0);
    await Played.leg(s, `take-up:${held.join(',')}`);
    // What the next frame reads, worked out while the player still reads, as the page's host does.
    EngineTakeUp.read(s);
    expect(PendingPlacements.held(s.campaign)).toEqual([]);
    expect(s.campaign.module).not.toBe(was.module.deref());
    await Late.collected();
    expect([was.world.deref() === undefined, was.module.deref() === undefined]).toEqual([true, true]);
    // And the next turn is told as before, from the world as it now stands.
    expect(r.said()).toBeTruthy();
    expect(PlayerView.chronicle(s.campaign)).toBe(PlayerView.chronicle(s.campaign));
  });
});

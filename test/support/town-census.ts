import { expect } from 'bun:test';
import { ObservationText, Spatial, type Entity, type World } from 'kyr-lang';
import { PlayTool } from '../../src/cli/play-tool';
import { Quarters } from '../../src/presentation/quarters';

// The reachability census of the first town (ways follow topology: the owner, 9 December, "we should never show more
// than four items"; OR-8098's remainder): on s0, iscoed and a1, every place of the town a way of the world reaches from
// its heart is reached by the ways a page offers, walking from place to place. A page's ways from a place are its own
// passages, but where one goes into another quarter whose heart a way from here goes to, it is that one way, to the
// heart (PlaceWays.quartered): so a place of another quarter that opens off the green, not off its heart, is on no
// page (Wapshott's ground, the circus's, had been put in the edge of town by its role, folded at the landing into the
// way to the home fields, and not a way from there). And the census prints how many ways the heart has, for the
// commit to quote: before topology, the landing at Porthalen (iscoed) 17 on its page, Lowmouth's (a1) 20.
export class TownCensus {
  // The world's ways, each place's to the places they go to.
  static ways(world: World): Map<string, string[]> {
    const out = new Map<string, string[]>();
    for (const c of world.related('connects')) { out.set(c.args[1]!, [...out.get(c.args[1]!) ?? [], c.args[2]!]); }
    return out;
  }
  static walked(from: string, next: (at: string) => string[]): Set<string> {
    const seen = new Set([from]), queue = [from];
    while (queue.length) {
      for (const to of next(queue.shift()!)) { if (!seen.has(to)) { seen.add(to); queue.push(to); } }
    }
    return seen;
  }
  // One seed's census: its first town walked as its pages offer, against its world's ways.
  // ways: the most ways the heart may have of its own (measured when the scenarios' places went to their quarters,
  // OR-8150: before it, iscoed 27 and a1 33; with the town's own places alone in their quarters, 17 and 23; the drove's
  // pens and customs-house and the Hall's avenue stay on the landing until a way about a town takes a short walk's
  // minutes, OR-8151).
  static async census(seed: string, ways: number) {
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', seed, '--as', 'human/warrior/Wenna']));
    const world = journey.session.campaign.world, byId = ObservationText.presented(world) as Map<string, Entity>;
    const heart = 'region__s1_green', town = 'region__s1', all = this.ways(world);
    const inTown = (id: string) => Spatial.ancestry(byId, id).some(e => e.id === town);
    const quarters = Quarters.of(world, byId, heart) ?? [];
    const quarterOf = new Map(quarters.flatMap(q => q.places.map(p => [p, q] as const)));
    const plain = this.walked(heart, at => (all.get(at) ?? []).filter(inTown));
    // A page's ways from a place: into a quarter not its own whose heart is a way from here, that way alone.
    const paged = this.walked(heart, at => {
      const to = (all.get(at) ?? []).filter(inTown), mine = quarterOf.get(at);
      return to.map(x => {
        const q = quarterOf.get(x);
        return q && q !== mine && x !== q.heart && to.includes(q.heart) ? q.heart : x;
      });
    });
    const lost = [...plain].filter(p => !paged.has(p)).map(p => `${p} (${byId.get(p)?.name})`);
    // The heart's own ways within the town: a road out to another country or hex is the map's, never the page's (the
    // owner, 25 November), and had raised the count with each province placed (the corpus raise's Bell Landing, 11
    // December), nothing on the page changed by it.
    const own = (all.get(heart) ?? []).filter(inTown);
    console.log(`${seed}: ${plain.size} places of the town reached from its heart; the heart's own ways in the town `
      + `${own.length}; quarters ${quarters.map(q => q.name).join(', ') || 'none'}`);
    expect(plain.size).toBeGreaterThan(3);
    expect(lost).toEqual([]);
    expect(own.length).toBeLessThanOrEqual(ways);
  }
}

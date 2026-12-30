import { describe, expect, it } from 'bun:test';
import { KeptLives, type KeptLife } from '../scripts/story-graph/kept-lives';
import { LivedChecks } from '../scripts/story-graph/lived-checks';

// Play kept as regression tests (brief X): each trace of test/fixtures/traces, kept by `kyrie play … --keep <name>`
// or `kyrie keep <transcript.json> <name>`, played again, and held to where it came to when it was kept.
// Re-pinned in r5 (OR-5443). The town's initial hire changes from 200 to 300. The three tower steps keep the
// same commands, watch, place and words (scripts/trace-repin.ts, run 50666972773).
// Re-pinned, 26 December (objectives-1226): the Warm Wall's own words cut to pay for its aims (test/adventures-led):
// the two traces of it end where they ended, by the same commands, each told with those sentences gone alone.
// Re-pinned: wren-tower-climbed's digests (three steps) by scripts/trace-repin.ts, 30 November (guard-1130,
// OR-4703): a creature's gear id holds no slash now (Overlays.gearId: shortbow/small is ..._shortbow_small), which
// moves the world's key where a small folk's gear is; every event of the replay and of the golden walk, its turns
// said, rule firings and outcomes, came out the same with only those ids read alike.
// Re-pinned again, 2 December (integrate-1202): the three provinces placed late (the Candlewood, Ostrel Mere, the
// Skirl) move the world's key; the replay comes where it came.
// Re-pinned again, 7 December (common-1207, OR-7704): the first country and its first town are named in Common now
// (Gothgiba is Highburgh, Barzelrehes Ironedge), variety over pins; the replay comes where it came.
// Re-pinned again, 6 December (town-1210, OR-7930): the first town's own encounters (the children's game and the wax
// under the door, seen on the green) teach the company on its first step; variety over pins; it comes where it came.
// Re-pinned again, 7 December (purse-1213, OR-7390): the gnolls who wait to come into a deep site's first level are
// diggers under every kind of deep, not the barrow's alone, and wren's country holds workings (w9's adit) whose
// newcomers wait from the start, so the world's key moves at the first step; the three steps (the green, the shrine,
// the climb to its view) go nowhere near them, and it comes where it came.
// Re-pinned again, 11 December (arcana-1219, OR-8179): a lesser arcanum, Autumn, rolled in the grand treasure tier,
// moves the world's key at the first step; the three steps go nowhere near a grand hoard, and it comes where it came.
// Re-pinned again, 11 December (suite-1211): the SRD's dazzled condition and Flare (0a9287d52), new to the catalog,
// move the world's key at the first step; the three steps cast nothing and dazzle no one, and it comes where it came.
// Re-pinned again, 14 December (feel-1214): the adventure corpus raised and deepened (0a4dde19d, a fifty-ninth
// adventure among them) moves the world's key at the first step; it comes where it came.
// Re-pinned again, 19 December (names-1219, OR-8722): the first country named in the languages library's Common
// (Highburgh is Brookvillage, Bearhurst Bearswood, Wildholt Wildgrove); the told text is the kept one with those
// three names mapped and nothing else, and it comes where it came.
// Re-pinned again, 20 December (vary9-1219, OR-9001, OR-9002): a price on the raiders is told to one who sits with the
// widow or overhears the elders, and the reeve is asked of the sea-gate on grounds read or seen, which moves the
// world's key at the first step; the three steps meet none of them, and it comes where it came.
// Re-pinned again, 21 December (defects12-1221, OR-9201): no way below ground joins places more than a level apart,
// so the stair under the fallen stones is one down from the hill, and each deep's shortcuts and its floors' climbs go
// one level, which moves the world's key at the first step; the three steps go nowhere under ground, and it comes
// where it came.
// Re-pinned again, 21 December (takeup-1221, OR-9360): what a member could wield is said of the kinds they carry, not
// of every kind the world holds (belongings.kyr's equip_item, its one reader, equips what a member owns), and the
// Numbered House's mirror is withheld only where the company stands at its ring, which moves the world's key at the
// first step; the three steps equip nothing and go nowhere near the House, and it comes where it came.
// Re-pinned again, 21 December (typed-1221, OR-5201): the rules' core names what a site is on the land for the map's
// sign (land_tower, land_barrow, land_shrine, land_grove, land_ford, land_gate), six entities in every world, which
// moves the world's key at the first step; the three steps read none of them, and it comes where it came.
// From 22 December (OR-9561) the landing gate re-pins a trace whose checksums moved on either side of a rebase
// (scripts/landing/traces-repin.sh), only where it comes where it came, and says so in its own commit; a re-pin by hand
// needs no line here.
// Each held too to its world's graph, read from its declarations alone (OR-13683): what a life came to, no graph of its
// world may say none can.
describe('kept traces', () => {
  for (const name of KeptLives.names()) {
    let life: Promise<KeptLife> | undefined;
    const lived = () => life ??= KeptLives.of(name);
    it(`come to what they came to: ${name}`, async () => {
      const { came, kept } = await lived();
      expect(came).toEqual(kept);
    }, 120000);
    it(`come to nothing the graph of their world says none can: ${name}`, async () => {
      const { graph, life: of } = await lived();
      expect(new LivedChecks(graph).misses(of)).toEqual([]);
      expect(of.acts.size).toBeGreaterThan(0);
    }, 120000);
  }
});

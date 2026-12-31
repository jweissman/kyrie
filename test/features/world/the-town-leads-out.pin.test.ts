import { describe, expect, it } from 'bun:test';
import { Kept } from '../../support/kept';
import { HonestPlayer } from '../../support/honest-player';
import { HexBoundary } from '../../../src/hex-boundary';
import { Earned, ModuleWriter } from 'kyr-lang';
import { DoableJourneys } from '../../../src/presentation/doable-journeys';

// Feature pins: see test/features/choice/consequence.pin.test.ts. World › The town leads out (the owner, 1 December:
// the reference town may give one grounded lead per adventure province, seen in town, asked of one person, only after
// the company's first return from the deep): what a life led by the page alone comes to. The leads themselves, asked
// for and followed on the reference life, are test/features/world/the-second-expedition's, which walks its first trip.
describe('World › The town leads out', () => {
  // The slice keeps its hex (the owner's playtest of 24 December, OR-9746: "I kept getting taken to the world map and
  // paths beyond the hex; finally I was actually granted the world map for some reason (a little obscure)"). A life on
  // talirawe, the owner's seed, of the lost origin, followed by the page's leads alone (HonestPlayer): into the old
  // workings under the stones (since 28 December through the crypt under the church, DR-510), back to the town, where
  // the first province's lead is seen and asked of the chandler (the three-night candles).
  // Her lead had handed over a map of the district unsaid: the world map was earned, and
  // the page led the life out by the road, to the edge of another country and into a far dungeon hexes off (46 of 170
  // moves out of the hex, red before). Now no map is given, and every place it stands in is in the town's own hex.
  // About thirty-five seconds.
  it('a life on talirawe led by the page through the village, the crypt and the deep never leaves the hex', async () => {
    const journey = await Kept.asked(['--world', 'talirawe', '--origin', 'lost', '--as', 'human/warrior/Gytha']);
    const s = journey.session, c = s.campaign, h = new HonestPlayer(s);
    const at = () => c.world.one('at', c.playerActor ?? 'party') ?? '';
    const home = HexBoundary.hex(c.module, at()), out: string[] = [], been = new Set<string>();
    for (let n = 0; n < 130 && c.running && await h.step(); n++) {
      been.add(at());
      if (HexBoundary.hex(c.module, at()) !== home) { out.push(`${n}: ${at()}`); }
    }
    // No map of the land given on the way. That a province's lead, asked, gives its aim (the way in within the hex) and
    // no map is the first test's: this life had asked the chandler of the Hume; since OR-10361 redrew its town it
    // follows its own aim down the workings instead.
    expect(Earned.of(c.world, c.playerActor)).not.toContain('the_map');
    expect(out).toEqual([]);
    // The core loop walked: the village, the crypt under its church, and the deep that opens off it (DR-510, 28
    // December: until then by the old woods).
    expect([...been].some(p => /_s1_ud_/.test(p)) && been.has('region__s1_crypt_vault')).toBe(true);
  }, 240_000);
  // And with a map of the land carried (OR-9840; the owner, 25 November: "Ways to another hex appear only on the map …
  // crossing hexes begins by opening the map, and an aim whose way leaves the hex leads, in gold, to the map"). The
  // same life, the map earned from the start (as the fourth level earns it). Before,
  // the town's glance led the road out to the bridge over the Redwater, the edges of Shadowgrove and Snakesfen and the
  // woods of Wolvesgrove (leads beyond the hex at seven turns), and the life walked out of the hex (4 of 130 moves).
  // Now the scene leads with no way beyond the hex but the aim's own gold. About thirty seconds.
  it('a life on talirawe with the map carried is led by the page to no way beyond the hex', async () => {
    const journey = await Kept.asked(['--world', 'talirawe', '--origin', 'lost', '--as', 'human/warrior/Gytha']);
    const s = journey.session, c = s.campaign, h = new HonestPlayer(s), actor = c.playerActor ?? 'party';
    c.commitWorld(c.world.apply([{ kind: 'assert', call: ModuleWriter.call('earned', actor, 'the_map') }]));
    c.refreshProjection();
    expect(Earned.of(c.world, actor)).toContain('the_map');
    const at = () => c.world.one('at', actor) ?? '';
    const home = HexBoundary.hex(c.module, at()), out: string[] = [], led: string[] = [];
    for (let n = 0; n < 130 && c.running && await h.step(); n++) {
      if (HexBoundary.hex(c.module, at()) !== home) { out.push(`${n}: ${at()}`); }
      const g = h.glanced;
      led.push(...g.glance.acts.filter(a => !a.continues && DoableJourneys.beyond(g.screen, a))
        .map(a => `${n}: ${a.label}`));
    }
    expect(led).toEqual([]);
    expect(out).toEqual([]);
  }, 240_000);
});

import { describe, expect, it } from 'bun:test';
import { TalkWay } from '../../support/talk-way';
import { TwoExpeditions } from '../../support/two-expeditions';
import { PlayTool } from '../../../src/cli/play-tool';
import { HonestPlayer } from '../../support/honest-player';
import { HexBoundary } from '../../../src/hex-boundary';
import { Earned, ModuleWriter } from 'kyr-lang';
import { DoableJourneys } from '../../../src/presentation/doable-journeys';

// Feature pins: see test/features/choice/consequence.pin.test.ts. World › The town leads out (the owner, 1 December:
// the reference town may give one grounded lead per adventure province, seen in town, asked of one person, only after
// the company's first return from the deep; data/generation/town/notice.kyrt's returnlead, RegionGates.leads). The
// reference life on s0 (TwoExpeditions): down under the stones and back, and on the green, come home, a pedlar's cart
// of Lull cloth, half of it unravelled, which Finnan is asked about. She tells of the Lull and gives no
// map (hers had earned the world map unsaid: OR-9746). Its aim is the way in, which a gold-follower is led to, where
// the Lull is installed (Frontier.province): its way within the first town's own hex, a track off the old woods
// hidden until she tells of it (OR-8125), not its gate hexes off. Before the first return the green shows nothing of
// it. The trust contracts hold at every turn (MarkTruth, TrustCensus). About eighteen seconds, CI's suite.
// OR-8722, 19 December: the first country's places named in Common, its names re-pinned on purpose (Oakhythe is
// Streamhold).
describe('World › The town leads out', () => {
  it('after the first return, a sign on the green is asked of one person, and its aim leads a life into the province',
    async () => {
      const w = await TwoExpeditions.start({ follow: true, census: true });
      const seen = (trip?: string) => w.steps.filter(x => !trip || x.trip === trip).map(x => x.told.join(' '))
        .filter(x => /handcart|Lull/.test(x)).join(' ');
      await w.first(); await w.back('main');
      // The start stays empty: nothing of the province was seen in the town before the company went down.
      expect(seen('town')).toBe('');
      w.trip = 'lead';
      await w.to('green');
      // On the landing from the homecoming itself, on the way to the inn, met there or not (OR-8125).
      expect(seen()).toMatch(/good cloth on a pedlar[’']s handcart here has half unravelled/);
      await w.to('taproom');
      await w.act('^Ask Finnan about the unravelled cloth');
      const told = w.steps.at(-1)!.told.join(' ');
      expect(told).toMatch(/[‘']Lull cloth,[’'] says Finnan/);
      expect(w.holds('knows', 'party', 'region__gate_lull_beyond')).toBe(true);
      expect(w.s.aim).toBe('Take the north track from the old ride toward the Lull.');
      expect(w.holds('earned', 'party', 'the_map')).toBe(false);
      // A gold-follower: the one row in the aim's gold, else out of the talk; nothing chosen for its words.
      // Its way in is in the town's own hex (OR-8125): a track off the old woods, hidden until Finnan told of it.
      for (let i = 0; i < 12 && w.at() !== 'region__way_lull' && !w.wiped(); i++) {
        const gold = w.rows().find(x => x.aspects.includes('undertaking'));
        const leave = w.rows().find(x => TalkWay.leaves(x));
        const next = gold ?? leave;
        if (!next) { throw new Error(`nothing leads on at ${w.at()}: ${w.rows().map(x => x.label).join(' | ')}`); }
        await w.say(next.id, next.label);
      }
      expect(w.at()).toBe('region__way_lull');
      expect(w.campaign.installed).toContain('plull');
      // OR-9542. The signpost is where the loop began. Follow the first promoted gold row
      // into the adventure itself, both as Finnan left us and with the world map earned.
      const cell = HexBoundary.hex(w.campaign.module, w.at()!);
      expect(cell).toBeDefined();
      expect(HexBoundary.hex(w.campaign.module, 'plull__march_road')).toBe(cell);
      const mapped = w.fork('s0');
      mapped.campaign.commitWorld(mapped.world.apply([
        { kind: 'assert', call: ModuleWriter.call('earned', 'party', 'the_map') }]));
      mapped.campaign.refreshProjection();
      mapped.s = mapped.r.said('look');
      for (const walk of [w, mapped]) {
        expect(walk.holds('earned', 'party', 'the_map')).toBe(walk === mapped);
        const rows = walk.s.offer.primary, gold = rows.find(o => o.aspects.includes('undertaking'));
        expect(gold, JSON.stringify({ map: walk === mapped, aim: walk.s.aim, rows })).toBeDefined();
        await walk.say(gold!.id, gold!.label);
        expect(walk.at(), JSON.stringify({ map: walk === mapped, aim: walk.s.aim, rows })).toBe('plull__march_road');
        expect(walk.holds('earned', 'party', 'the_map')).toBe(walk === mapped);
      }
      expect(w.breaches).toEqual([]);
      expect(w.path.breaches).toEqual([]);
      expect(w.path.judged).toBeGreaterThan(0);
    }, 600000);
  // Found without its lead too (OR-9520): a waymark at the open place its track leaves, noticed by the company's watch
  // once it is back from the deep, one at a time a place, whichever the town leads to meanwhile. The first trip by the
  // same ways sees none. Nobody is asked: the old ride's shows, the Lull is gone into by it, and the next off the ride
  // shows then. The aim is the Lull's own from its way in, and its gold leads on into it. About twenty seconds.
  it('after the first return, a waymark on the old ride is noticed, nobody asked, and its track leads into the Lull',
    async () => {
      const w = await TwoExpeditions.start({ follow: true, census: true });
      const found = () => w.world.related('knows', 'party').map(r => /__way_(\w+)_known$/.exec(r.args[1]!)?.[1])
        .filter(x => !!x);
      const mark = (name: string) => `Its arm reads: ${name}.`;
      await w.first(); await w.back('main');
      expect(found()).toEqual([]);
      expect(w.steps.filter(x => /waymark/.test(x.told.join(' '))).map(x => x.label)).toEqual([]);
      // A night's sleep first, and what the first trip taught taken up: the barrow's fights keep a company longer since
      // OR-12300, and one that sets out again weary, or by night, is led to a bed before the Lull.
      await w.to('green'); await w.to('shrine');
      await w.maybe('^Take a pallet|^Rest six hours|^Work for .* keep'); await w.maybe('^Wait until first light');
      for (let i = 0; i < 4 && await w.maybe('^(Take|Have \\w+ take) (?!a pallet|your leave|up )'); i++) { /* */ }
      w.trip = 'waymark';
      await w.to('green'); await w.to('wood_edge'); await w.to('wood_ride');
      // Said where it lies, and its way offered under it: the Lull's, and no other of the sixteen off the ride.
      expect(w.said()).toContain('A waymark lies fallen where a track goes off north. ' + mark('the Lull'));
      // (Once each: a way is among the rows and among the ways on too. One somebody on the green had told of as the
      // company went is known by their word, and is no waymark's: OR-13285.)
      const told = (id: string) => w.holds('knows', 'party', `hearsay__${/__way_(\w+)$/.exec(id)?.[1]}_told`);
      const ways = w.rows().filter(x => /^To the way to /.test(x.label) && !told(x.id));
      expect([...new Map(ways.map(x => [x.id, x.aspects]))]).toEqual([['exit:region__way_lull', ['exploration']]]);
      // One at a time a place: the first of those off the wood's edge, passed on the way, and the Lull off the ride.
      // (Which is first at the edge is the country's own draw: Eelbell till an abbey stood in the forest countries, 31
      // December, and Tolleth since.)
      const off = found().map(x => w.world.related('connects', `region__way_${x}_track`).flatMap(r => r.args)
        .find(p => /_wood_/.test(p)));
      expect([off, found().at(-1)]).toEqual([['region__s1_wood_edge', 'region__s1_wood_ride'], 'lull']);
      expect(w.holds('region__gate_lull_lead_led', 'party')).toBe(false);
      await w.say('exit:region__way_lull', 'To the way to the Lull');
      expect(w.campaign.installed).toContain('plull');
      // Back on the ride, the next waymark there; and in again.
      await w.to('wood_ride');
      expect(w.said()).toContain(mark('the Ossel delta'));
      await w.say('exit:region__way_lull', 'To the way to the Lull');
      // The aim true afterwards: the Lull's own, its gold the road on into it, by the way within the hex; then the inn,
      // its keeper asked; the Fold-stone, and sat down there until the valley opens, never round again (OR-10561); and
      // in, by the road that opens.
      const [ask, wait, go] = ['Ask at the Waiting Woman', 'Wait at the Fold-stone', 'Go down into the Lull'];
      for (const [aim, to] of [[ask, 'march_road'], [ask, 'sx_street'], [ask, 'sx_taproom'], [ask, 'sx_taproom'],
        [wait, 'sx_street'], [wait, 'fold_stone'], [wait, 'fold_stone'], [go, 'tump_shoulder']] as const) {
        expect(w.s.aim).toStartWith(aim);
        const gold = w.s.offer.primary.find(o => o.aspects.includes('undertaking'));
        expect(gold, JSON.stringify(w.s.offer.primary)).toBeDefined();
        await w.say(gold!.id, gold!.label);
        expect(w.at()).toBe(`plull__${to}`);
      }
      expect(w.holds('earned', 'party', 'the_map')).toBe(false);
      expect(w.breaches).toEqual([]);
      expect(w.path.breaches).toEqual([]);
      expect(w.path.judged).toBeGreaterThan(0);
    }, 600000);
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
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', 'talirawe', '--origin', 'lost',
      '--as', 'human/warrior/Gytha']));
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
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', 'talirawe', '--origin', 'lost',
      '--as', 'human/warrior/Gytha']));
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

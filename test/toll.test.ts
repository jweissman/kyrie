import { describe, expect, it } from 'bun:test';
import { WorldAssembler } from '../src/world/world-assembler';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { PlaySession } from '../src/session/play-session';
import { ModuleWriter, type Change } from 'kyr-lang';
import { ScreenModel } from '../src/ui/screen-model';
import { DangerSense } from '../src/presentation/danger-sense';
import { Narrator } from '../src/presentation/narrator';
import { PlayerView } from '../src/presentation/player-view';
import { Played } from './support/played';

// Running a toll is going on along the road past the bar without paying. In a1 the lord's reeve keeps the bar at the
// bridge over the Deepwater, where paths go off into five woods and fens: a company that came over the bridge from
// Sedgebrook and turned off into Oakhurst (Wǽttún and Eikwudu, before the heartland's places had Common names) was
// outlawed for it, and riders sent after it. Turning off the road, or back the way it came, is not running the toll;
// going on to Millholm is.
class Toll {
  static async start() {
    const w = await WorldAssembler.assemble('a1', NodeBundleSource.shared,
      { origin: 'wanderer', party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] });
    const s = await PlaySession.start(w.path, 'a1', w.source);
    const c = s.campaign as unknown as { world: { apply(c: Change[]): unknown }; commit(w: unknown): void };
    c.commit(c.world.apply([{ kind: 'assert', call: ModuleWriter.call('at', 'party', 'region__s3_green') }]));
    // Over the bridge from Sedgebrook, to the bar.
    await Played.leg(s, 'go(region__road_s2_s3_on,region__s2_s3_way)');
    return s;
  }
  static outlawed(s: PlaySession) {
    return s.campaign.module.entities.some(e => e.id.endsWith('__chief')
      && s.campaign.world.test(ModuleWriter.call('hostile', e.id, 'party')));
  }
}

describe('the lord\'s toll at the bridge', () => {
  it('is not run by turning off the road into the wood, nor by turning back', async () => {
    const wood = await Toll.start();
    await Played.leg(wood, 'go(region__z3_way2,region__z3_deep)');
    expect(Toll.outlawed(wood)).toBe(false);
    const back = await Toll.start();
    await Played.leg(back, 'go(region__road_s2_s3_on,region__s3_green)');
    expect(Toll.outlawed(back)).toBe(false);
  }, 120000);
  // Played in cov7: up to the bar from the town, off by a track to a barrow and back, and home down the same road,
  // and the lord's riders were waiting at the inn for "a company that turned on his toll". A way off the road leaves
  // the company on the side of the bar it came from.
  it('is not run by going off the road and back, then home the way it came; and is, going on', async () => {
    for (const [on, outlawed] of [['region__road_s2_s3_on,region__s3_green', false],
      ['region__road_s2_s3,region__s2_green', true]] as const) {
      const s = await Toll.start();
      await Played.leg(s, 'go(region__z3_way2,region__z3_deep)');
      await Played.leg(s, 'go(region__z3_way2,region__s2_s3_way)');
      await Played.leg(s, `go(${on})`);
      expect([on, Toll.outlawed(s)]).toEqual([on, outlawed]);
    }
  }, 120000);
  // Paid once, the tally is good both ways for a week: the company goes on, and comes back, and goes again, and the bar
  // goes up each time (every passing paid again had made the roads too dear to use: the owner, 31 October).
  it('lets a company that paid by, both ways, for a week', async () => {
    const s = await Toll.start(), purse = () => s.campaign.readout.creatures
      .find(c => c.id === s.campaign.state.partyIds[0])!.state.gold ?? 0;
    const pay = s.campaign.module.actions!.find(a => /^Pay the lord's toll/.test(a.name))!;
    const paid = (await Played.leg(s, `${pay.id}(party,region__s2_s3_way)`)).response ?? '';
    expect(paid).toContain('Good both ways till this day next week');
    const left = purse();
    for (const on of ['region__road_s2_s3,region__s2_green', 'region__road_s2_s3,region__s2_s3_way',
      'region__road_s2_s3_on,region__s3_green', 'region__road_s2_s3_on,region__s2_s3_way']) {
      await Played.leg(s, `go(${on})`);
    }
    await Played.leg(s, 'go(region__road_s2_s3,region__s2_green)');
    expect([Toll.outlawed(s), purse()]).toEqual([false, left]);
  }, 120000);
  // A lone novice who fights the toll-house dies (the placement measure, CB-04: the reeve and his two men beat a lone
  // warrior nine times in ten); a road trouble is the player's to fight, not the road's to force. So the bar is told
  // beyond him before he chooses, the toll paid or talked down leads, a fight is marked beyond him and asked before it
  // is begun, and the way back is open.
  it('tells a lone warrior the toll-house is beyond him, and leads with the toll, not a fight', async () => {
    const s = await Toll.start(), screen = ScreenModel.build(s.campaign);
    const keepers = screen.people.filter(p => /^tollKeepers__(chief|keepers)$/.test(p.id));
    expect(keepers.map(p => DangerSense.grave.has(p.reckoning!.danger))).toEqual([true, true]);
    const led = Narrator.leaf(s.campaign, screen).glance!.acts;
    expect(led.slice(0, 2).map(a => a.command)).toEqual([expect.stringMatching(/__pay_toll\(/),
      expect.stringMatching(/__talk_toll\(/)]);
    for (const fight of led.filter(a => a.command?.startsWith('attack('))) {
      expect([fight.note, fight.marks.find(m => m.kind === 'fight')?.ask]).toEqual(['beyond you', true]);
    }
    expect(PlayerView.choices(s.campaign).map(c => c.choice.id)).toContain('go(region__road_s2_s3_on,region__s3_green)');
  }, 60000);
  it('is run by going on along the road without paying', async () => {
    const s = await Toll.start();
    await Played.leg(s, 'go(region__road_s2_s3,region__s2_green)');
    expect(Toll.outlawed(s)).toBe(true);
  }, 60000);
});

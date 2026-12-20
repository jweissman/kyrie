import { describe, expect, it } from 'bun:test';
import { Alone } from '../support/alone';
import type { Journey } from '../../src/session/journey';
import { Pursuit } from '../../src/session/pursuit';
import { Itineraries } from '../../src/presentation/itinerary';
import { ScreenModel } from '../../src/ui/screen-model';
import { Narrator } from '../../src/presentation/narrator';
import { PlayerFrame } from '../../src/presentation/player-frame';
import { Knowing } from '../../src/presentation/knowing';
import type { Glance } from '../../src/presentation/glance-types';

// The gold at a bar on the aim's road (OR-5903): on s0 the road south to Thackrow had been gold past the deserters'
// toll at the s3–s4 way, charted as "Open the map", and the map opened over it marked nothing; fought, the deserters
// wiped the company. A demand on the aim's way (AimDemand): someone here who does not let the company be, and an act
// that would have them let it (its success asserts that they tolerate it), is the step before the way on. The
// toll-road kit's deserters alone on a road of two rooms and a bar (see Alone; test/small/toll-stops-once).
const host = `
  Place town "Hythe" is settlement.
  Place green "the green" is room within town at 0, 0 outdoors.
  Place bar "the bar on the road" is room within town at 1, 0 outdoors.
  Place far "the far end of the road" is room within town at 2, 0 outdoors.
  Passage near_road "the road to the bar" is road between green and bar taking 10 minutes.
  Passage far_road "the road on" is road between bar and far taking 10 minutes.
  Person innkeeper "Mag" at green { Role "who keeps the inn". Ancestry human. Peaceable. Pronouns she. }
  Company party "You" of 1 at green.
  Objective onward when not been(party, far) toward far "Go on to the far end of the road.".`;
class Bar {
  static async start(coin: number, seed?: string): Promise<Journey> {
    const a = await Alone.start({ id: 'toll', bundle: '../../data/kits/toll-road/deserters/module.json', host,
      exports: ['green', 'bar', 'far', 'innkeeper'], imports: { post: 'bar', market: 'green', provider: 'innkeeper' }, ...seed ? { seed } : {} });
    a.journey.coin(coin);
    const aim = a.journey.campaign.module.objectives?.find(o => /onward$/.test(o.id))?.id;
    Pursuit.follow(a.journey.campaign, aim);
    await a.journey.play('To the bar on the road');
    return a.journey;
  }
  static glance(j: Journey): Glance {
    const c = j.campaign;
    return Narrator.leaf(c, Itineraries.charted(c, ScreenModel.build(c))).glance!;
  }
  static gold(j: Journey): string[] {
    return this.glance(j).acts.filter(a => a.continues || a.aspects.includes('undertaking')).map(a => a.label);
  }
}

describe('the gold at a bar on the road an aim takes', () => {
  it('recognises an opponent by the grounded act even if the public choices trade ids', async () => {
    const { campaign } = await Bar.start(20), rows = PlayerFrame.of(campaign).rows;
    const fight = rows.find(r => r.action.schema === 'attack')!;
    const other = { ...fight, action: { ...fight.action, schema: 'parley' } };
    const renamed = { ...fight, choice: { ...fight.choice, id: 'stand' } };
    expect(Knowing.threats(campaign, [renamed])).toEqual([fight.action.bindings!.opponent!]);
    expect(Knowing.threats(campaign, [other])).toEqual([]);
  });
  it('is on paying the toll, not on the road on past it', async () => {
    const j = await Bar.start(20);
    expect(Bar.gold(j)).toEqual([expect.stringMatching(/^Pay the deserters' toll/)]);
    expect(Bar.glance(j).continuance).toMatchObject({ kind: 'gilded' });
  });
  it('goes on along the road once the toll is paid', async () => {
    const j = await Bar.start(20);
    await j.play('Pay the deserters\' toll, four coin');
    expect(Bar.gold(j)).toEqual(['To the far end of the road']);
  });
  it('is on talking the sergeant round where the purse cannot pay it', async () => {
    const j = await Bar.start(2);
    expect(Bar.gold(j)).toEqual([expect.stringMatching(/^Tell the sergeant his war is over/)]);
  });
  it('says the bar, and leads no way on past it, where nothing here would meet it', async () => {
    // Said badly (under this seed), the sergeant does not hear it twice (talkedTo).
    const j = await Bar.start(0, 'a');
    await j.play('Tell the sergeant his war is over, and the road is not his');
    expect(Knowing.tolerates(j.campaign, 'toll__keepers')).toBe(false);
    expect(Bar.gold(j)).toEqual([]);
    expect(Bar.glance(j).continuance).toEqual({ kind: 'frontier', need: true,
      said: 'The way on is held by Sergeant Mawr, and nothing here would let you past now.' });
  });
});

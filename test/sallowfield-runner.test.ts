import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { Journey } from '../src/session/journey';
import { PlaySession } from '../src/session/play-session';
import steps from './fixtures/sallowfield/journey.json';

const campaign = 'data/campaigns/sallowfield.campaign.json';

describe("Three Nights at Sallowfield: Kit's sash", () => {
  it('turns a kindly treated scout into the village runner instead of a truth or a lie', async () => {
    const journey = await Journey.start(campaign, 'sallowfield-runner');
    journey.roll('pass');
    await journey.play(...steps.muster, ...steps.toTheFord,
      'To the ford meadow', 'To the reed marsh', '=day 2 17:40',
      'Take the boy in the reeds before he sees you', 'To the ford meadow', 'To Sallowfield green',
      'Into the Ploughshare', 'Ask the boy what he was doing in the reeds',
      'Tell the boy he will be fed and sent home when it is over');
    const drill = journey.measure('drillBonus', 'party');
    await journey.play('Give Kit Lowes the red sash and ask him to run orders for Sallowfield');
    expect(journey.holds('lowesRunner', 'party')).toBe(true);
    expect(journey.holds('lowesCarries', 'party')).toBe(false);
    expect(journey.at('lowes')).toBe('sallowfield__green');
    expect(journey.measure('drillBonus', 'party')).toBe(drill + 1);
    expect(journey.matches('Send the boy back to Wyre')).toHaveLength(0);
    expect(journey.page).toMatch(/Not a boy in a cellar/);
  }, 180000);
});

// The wall at the ford is a thing the company made (Make, OR-10482): there to be looked over where it stands, and
// what tells a coach that walls the ford from one driven on ahead, which had been told as the wall all the same.
describe("Three Nights at Sallowfield: the coach at the ford", () => {
  const walls = (j: Journey) => j.campaign.world.related('sallowfield__walls').map(c => c.args);
  const road = 'To the east road, at the ford', chalked = /TICKETS HONOURED/;
  it('is a wall in the world once it is built, seen at the ford and from the road, and lost with the ford', async () => {
    const journey = await Journey.start(campaign, 'sallowfield-wall');
    journey.roll('pass');
    await journey.play(...steps.muster, ...steps.toTheFord);
    expect(walls(journey)).toEqual([]);
    await journey.play(...steps.wall);
    const [[wall, at]] = walls(journey) as [string[]];
    expect([at, journey.at(wall!)]).toEqual(['sallowfield__ford_stones', 'sallowfield__ford_stones']);
    expect(journey.page).toContain('The coach lies on its side across the stones');
    const again = Journey.of(PlaySession.resume(JSON.parse(JSON.stringify(journey.session.checkpoint()))));
    expect([walls(again), again.session.canonical() === journey.session.canonical()]).toEqual([walls(journey), true]);
    await again.play(road);
    expect(again.page).toMatch(chalked);
    const { campaign: c } = journey;
    c.commitWorld(c.world.apply([{ kind: 'assert', call: ModuleWriter.call('sallowfield__overrun', at!) }]));
    await journey.play('To the ford meadow', 'To the ford stones');
    expect(journey.page).toContain('The coach is char and iron tyres');
  }, 180000);
  it('is no wall where it has gone on ahead', async () => {
    const journey = await Journey.start(campaign, 'sallowfield-gone'), { campaign: c } = journey;
    c.commitWorld(c.world.apply([{ kind: 'assert', call: ModuleWriter.call('sallowfield__coachGone', 'party') }]));
    await journey.play('To the ford stones', road);
    expect(journey.page).not.toMatch(chalked);
  }, 60000);
});

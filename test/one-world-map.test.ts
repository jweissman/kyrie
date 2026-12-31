import { describe, expect, it } from 'bun:test';
import { PlayTool } from '../src/cli/play-tool';
import { Runner } from '../src/cli/runner';
import { PageOf } from './support/census-readers/page-of';

// The world map offered once (the owner's playtest of 20 November, P0: "I'm seeing three distinct 'open the world
// map' action offers … it has me losing faith in what I'm seeing"). A journey the four lead with across the country
// opens the map at where it goes, in its own words (DoableJourneys: chart); the page had drawn it in the world map's
// own row's words beside that row, on the road between Reedbridge and Wrackham. At every turn of a1's
// first acts (and of the warrior's walk: test/census-walks), in the place and in each of its lenses, at most one row
// says "Open the world map".
describe('the world map, offered', () => {
  it('once at most, over a1\'s first acts', async () => {
    const { journey } = await PlayTool.start(PlayTool.parse(['--earned', '--world', 'a1']));
    const r = new Runner(journey.session), over: string[] = [];
    for (let turn = 0; turn < 20; turn++) {
      if (PageOf.maps(journey.session) > 1) { over.push(`${turn}: ${journey.session.campaign.world.one('at', 'party')}`); }
      const next = r.said().offer.primary[0];
      if (!next) { break; }
      await r.ask(JSON.stringify({ act: next.id }));
    }
    expect(over).toEqual([]);
  }, 300000);
});

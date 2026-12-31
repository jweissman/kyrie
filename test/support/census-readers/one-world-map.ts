import { CensusReader, type Turn } from './census-reader';
import { PageOf } from './page-of';

// The world map offered once (the owner's playtest of 20 November, P0: "I'm seeing three distinct 'open the world map'
// action offers … it has me losing faith in what I'm seeing"). A journey the four lead with across the country opens
// the map at where it goes, in its own words (DoableJourneys: chart); the page had drawn it in the world map's own
// row's words beside that row, on the road between Reedbridge and Wrackham. test/one-world-map holds a1's first acts.
export class OneWorldMap extends CensusReader {
  override read({ s, turn }: Turn) {
    const maps = PageOf.maps(s);
    this.looked += maps;
    if (maps > 1) { this.wrong.push(`${turn}: ${s.campaign.world.one('at', 'party')}`); }
  }
}

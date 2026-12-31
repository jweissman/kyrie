import { describe, expect, it } from 'bun:test';
import { Itineraries } from '../src/presentation/itinerary';
import { JourneyFold } from '../src/presentation/journey-fold';
import { Travel } from '../src/session/travel';
import { Played } from './support/played';
import { Tiny } from './support/tiny';

// A journey is offered only where its first leg can be gone, by the test that is made of it (OR-13928): what the
// company knows of, what it knows a way to, and what it can set out for now are three things. Beyond a wall that wants
// a rope, a bear across the way, or the spider that waits at its end, the way home was a row, and pressed came to
// nothing.
const country = (quick: string, more = '') => `
  Place holm "Holm" is settlement. Place green "the green" is room within holm outdoors.
  Place moor "the moor" is wilderness. Place fen "the fen" is room within moor outdoors.
  Place tower "the old tower" is site within moor. Place foot "the tower's foot" is room within tower outdoors.
  Place inn "the inn" is room within holm indoors. Passage inn_door "the inn door" is door between green and inn.
  Passage quick ${quick} taking 5 minutes.
  Passage path "the path" is path between fen and foot taking 5 minutes.
  ${more}
  Company party "You" of 1 at foot. Goal false.`;
const waits = (who: string, more: string) => `Person hob ${who} at green { Role "a beast".
  Numbers 1. Level 5. Lair green. ${more} }`;
const track = '"the track" is path between green and fen';
const ways: Record<string, [way: string, more: string, why?: string]> = {
  open: [track, ''],
  wall: ['"the wall" is climb between green and fen needing climbing or rope', '', 'You would need climbing or a coil of rope'],
  bear: [track, `${waits('"the bear"', `Species bear. Temperament territorial.
    State held blocking "The bear stands across it.".`)} Initially Assert guards(hob, quick).`, 'The bear stands across it'],
  spider: [track, `${waits('"the spider"', 'Species spider. Temperament ambush.')}
    Initially Assert lurks(hob, green).`, 'Something lies in wait beyond the track'],
};
class Fen {
  // Come out from the tower's foot into the fen, the way home over the way there is.
  static async at([way, more]: readonly [string, string, string?]): Promise<Tiny> {
    const t = await Tiny.start(country(way, more), { earned: true, party: [{ name: 'Ilse', raceId: 'human', classId: 'mage' }],
      horizon: ['belongings', 'services', 'inhabitants', 'probing', 'bonds'] });
    await t.perform('go(t__path,t__fen)');
    return t;
  }
  // Every place the page and the map give a journey to, and why any of them cannot be set out for.
  static given(t: Tiny): { offered: string[]; drawn: Record<string, string | undefined> } {
    const s = Itineraries.charted(t.campaign, t.screen);
    return { offered: JourneyFold.every(s).map(d => d.id),
      drawn: Object.fromEntries((s.mapped ?? []).map(d => [d.id, d.shut])) };
  }
}

describe('a journey whose first leg cannot be gone now', () => {
  it('is not offered, and is known on the map with what stands in the way, as the journey itself would say it', async () => {
    for (const [name, way] of Object.entries(ways)) {
      const t = await Fen.at(way), { offered, drawn } = Fen.given(t), why = way[2];
      expect([name, offered.includes('t__holm'), drawn.t__holm]).toEqual([name, !why, why]);
      // And pressed all the same, it is refused in the same words, or goes.
      const gone = await Travel.go({ campaign: t.campaign, perform: c => Played.perform(t.session, c) }, 't__holm');
      expect([name, gone.arrived, gone.stopped]).toEqual([name, !why, why]);
    }
  }, 60000);
});

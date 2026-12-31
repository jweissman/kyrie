import { describe, expect, it } from 'bun:test';
import { HonestPlayer } from './support/honest-player';
import { Tiny } from './support/tiny';

// An aim beyond one alone is kept while hands are found for it, and gone back to (OR-13926): whom to ask, where they
// are and the way there are one thing, said and led to the same from wherever the company stands. It had turned on
// where that was. In a shrine two doors from the inn a warrior was told that she knew no way to the wolves; and from
// the mouth of their workings, told on the green that they were beyond her, the gold went on down to them.
const holm = `
  Place holm "Holm" is settlement.
  Place green "the green" is room within holm outdoors. Place lane "the back lane" is room within holm outdoors.
  Place smithy "the smithy" is room within holm indoors. Place shrine "the shrine" is room within holm indoors.
  Place inn "the inn" is room within holm indoors.
  Place workings "the workings" is site. Place mouth "the adit mouth" is room within workings outdoors.
  Place hall "the low hall" is room within workings underground 1 down.
  Place side "the side drift" is room within workings underground 1 down.
  Passage alley "the alley" is path between green and lane.
  Passage forge "the smithy door" is door between green and smithy.
  Passage porch "the shrine door" is door between lane and shrine.
  Passage inn_door "the inn door" is door between lane and inn.
  Passage track "the track" is path between green and mouth taking 10 minutes.
  Passage arch "the arch" is path between mouth and hall. Passage drift "the drift" is path between mouth and side.
  Person nell "Nell" at inn { Role "a soldier". Ancestry human. Calling warrior. Level 3. Peaceable. Pronouns she. }
  Person wolves "the wolves" at hall { Role "a pack". Species wolf. Numbers 2. Level 2. Temperament territorial.
    Lair hall. }
  Initially Assert willing(nell, party). Initially Set hire(nell) to 4.
  Entity work: fact "At the inn, Nell, a soldier, is looking for work.". Initially Assert established(work).
  Initially Assert knows(party, work). Initially Assert tellsWhere(work, nell, inn).
  Entity lair: fact "Wolves keep the low hall of the workings.". Initially Assert established(lair).
  Initially Assert knows(party, lair). Initially Assert tellsWhere(lair, wolves, hall).
  Relation heard(group).
  Objective end when not dead(wolves) toward wolves "Put down {wolves}.".
  Objective ask when not heard(party) toward smithy "Ask at {smithy}.".
  Company party "You" of 1 at green. Initially Set quantity(party, gold) to 10. Goal false.`;
const said = 'Your aim\'s fight is beyond you alone: ask Nell, at the inn, to go with you.';
class Town {
  // One who has been about the town, and to the mouth of the workings, and gone to a place from there.
  static readonly round = ['lane', 'shrine', 'lane', 'inn', 'lane', 'green', 'smithy', 'green', 'mouth'];
  static async at(...to: string[]): Promise<Tiny> {
    const t = await Tiny.start(holm, { seed: 'shock0', horizon: ['services', 'needs', 'inhabitants', 'bonds', 'exploring'],
      party: [{ name: 'Tam', raceId: 'human', classId: 'warrior' }] });
    t.follow('end');
    for (const place of [...this.round, ...to]) {
      const way = t.screen.exits.find(e => e.destination.id === `t__${place}`);
      await t.perform(way!.acts.find(a => a.does === 'go')!.command!);
    }
    return t;
  }
}

describe('an aim beyond one alone', () => {
  it('leads to the same one from anywhere the company stands, and once she has joined, to the aim', async () => {
    for (const to of [['green'], ['green', 'smithy'], ['green', 'lane'], ['green', 'lane', 'shrine'], [], ['side']]) {
      const t = await Town.at(...to), h = new HonestPlayer(t.session), from = to.at(-1) ?? 'mouth';
      expect([from, t.gold.length, t.glance.need]).toEqual([from, 1, [said]]);
      const met = await h.until(() => t.campaign.readout.partyIds.length > 1, 6);
      expect([from, met, t.where()], h.log.join(' / ')).toEqual([from, true, 't__inn']);
      expect(h.log.join(' / ')).not.toContain('hall');
      // Hers were the hands it wanted: every step after is the aim's.
      await h.until(() => t.where() === 't__hall', 6);
      expect([from, t.where()], h.log.join(' / ')).toEqual([from, 't__hall']);
    }
  }, 60000);
});

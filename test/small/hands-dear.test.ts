import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// One alone whose aim's fight is beyond them, whoever would go along asking more than they have (OR-12516). Told that
// the fight was beyond him alone, and sent to somebody who asked a coin he had not got, a1's ranger was led on from
// there by the gold to the pit, the adit, the cut gallery and the she-bear's den, and died of it.
const row = (hire: number, more = '') => `
  Place holm "Holm" is settlement.
  Place green "the green" is room within holm outdoors.
  Place mill "the mill" is room within holm indoors.
  Place workings "the workings" is site.
  Place mouth "the adit mouth" is room within workings outdoors.
  Place adit "the adit" is room within workings.
  Place hall "the troll's hall" is room within workings.
  Passage lane "the lane" is path between green and mouth taking 10 minutes.
  Passage mill_door "the mill door" is door between green and mill.
  Passage way_in "the way in" is path between mouth and adit.
  Passage arch "the arch" is path between adit and hall.
  Person hob "Hob" at green { Role "a hired hand". Ancestry human. Calling warrior. Peaceable. Pronouns he. }
  Person troll "the troll" at hall { Role "a troll". Species troll. Level 6. }
  Initially Assert willing(hob, party). Initially Set hire(hob) to ${hire}. Initially Set quantity(party, gold) to 3.
  Objective slay when not dead(troll) toward hall "Put down {troll}.".
  Company party "You" of 1 at green.
  ${more}
  Goal false.`;
const grist = 'Relation milled(group). Objective grist when not milled(party) toward mill "Go up to {mill}.".';
const start = async (kyr: string) => (await Tiny.start(kyr, { horizon: ['conflict', 'belongings'],
  party: [{ name: 'Alma', raceId: 'human', classId: 'warrior' }] })).follow('slay');
const page = (t: Tiny) => [t.gold.map(a => a.label), t.glance.continuance?.said];
const dear = 'Your aim\'s fight is beyond you alone. Hob, at the green, would go with you for 12 coin: more than you have.';

describe('a fight beyond one alone, and nobody to be had for it', () => {
  it('is not led to: that, who would go and their price are said, and other work leads', async () => {
    const t = await start(row(12, grist));
    const work = [['Resolve to go up to the mill'], `${dear} There is other work in hand meanwhile.`];
    expect(page(t)).toEqual(work);
    // The way there is on the page for whoever would go, and gold from none of the places on it.
    expect(t.screen.exits.map(e => e.destination.name)).toContain('the adit mouth');
    await t.perform('go(t__lane,t__mouth)');
    expect(page(t)).toEqual(work);
    await t.perform('go(t__way_in,t__adit)');
    expect(page(t)).toEqual(work);
  }, 60000);
  const walked = async (t: Tiny) => {
    for (const step of ['lane,t__mouth', 'way_in,t__adit', 'way_in,t__mouth', 'lane,t__green']) { await t.perform(`go(t__${step})`); }
    return t;
  };
  it('leads to whoever would go once there is the coin', async () => {
    const t = await walked(await start(row(12, grist)));
    t.journey.coin(12); t.look();
    expect(page(t)).toEqual([['Talk to Hob'], 'Your aim\'s fight is beyond you alone: ask Hob, at the green, to go with you.']);
  }, 60000);
  // Set aside for the other work, it is gone back to as soon as there is the coin, whether its way was walked or not.
  it('is gone back to from other work once there is the coin', async () => {
    for (const been of [false, true]) {
      const t = await start(row(12, grist));
      if (been) { await walked(t); }
      t.follow('grist');
      expect(page(t)).toEqual([['To the mill'], undefined]);
      t.journey.coin(12); t.look();
      expect(page(t)).toEqual([['Resolve to put down the troll'],
        'Hob, at the green, would go with you now: the workings can be tried again.']);
    }
  }, 60000);
  // With no other work in hand, a place of the town not yet been to, and from outside the town the way home: never on
  // into more of the fight's own site, though nothing but the troll is beyond one alone there.
  it('leads home for paid work where there is no other work in hand, and never on into the fight\'s own site', async () => {
    const t = await start(row(12)), read = [page(t)], ways = [t.glance.following];
    const about = `${dear} Look about Holm for paid work.`, home = `${dear} Look for paid work at Holm.`;
    for (const step of ['mill_door,t__mill', 'mill_door,t__green', 'lane,t__mouth', 'way_in,t__adit', 'way_in,t__mouth']) {
      await t.perform(`go(t__${step})`); read.push(page(t)); ways.push(t.glance.following);
    }
    expect(read).toEqual([[['To the mill'], about], [[], dear], [[], dear], [['Enter Holm'], home],
      [['To the adit mouth'], home], [['Enter Holm'], home]]);
    // The way on in is on the page still, and is none of the aim's own ways beside the way home.
    expect(t.screen.exits.map(e => e.destination.name)).toContain('the adit');
    expect(ways).toEqual(read.map(() => undefined));
  }, 60000);
  // The coin found on the way there, a step or two from whoever would go: the gold goes back to them and never on. In
  // the pit, his hour's work there paid, the ranger was led down to the den, the one at the landing his for a coin.
  it('leads back to whoever would go from anywhere a known way comes from', async () => {
    const t = await start(row(12, grist).replace('path between green and mouth taking', 'path between green and ford taking')
      .replace('Passage way_in', `Place ford "the ford" is room outdoors.
  Passage track "the track" is path between ford and mouth.
  Passage way_in`)), help = 'Your aim\'s fight is beyond you alone: ask Hob, at the green, to go with you.';
    for (const step of ['lane,t__ford', 'track,t__mouth']) { await t.perform(`go(t__${step})`); }
    t.journey.coin(12); t.look();
    const read = [page(t)];
    for (const step of ['track,t__ford', 'lane,t__green']) { await t.perform(`go(t__${step})`); read.push(page(t)); }
    expect(read).toEqual([[['Out to the ford'], help], [['Enter Holm'], help], [['Talk to Hob'], help]]);
  }, 60000);
  // Of two who would go, both met, whoever the company would come to first (OR-12901): at the door of the cisterns a
  // cleric had been sent back to a man in the town for his coin less, past one a step behind her.
  it('leads to the nearer of two who would go, wherever the company stands', async () => {
    const t = await start(row(5).replace('path between green and mouth taking', 'path between green and ford taking')
      .replace('Passage way_in', `Place ford "the ford" is room outdoors.
  Person una "Una" at ford { Role "a hired hand". Ancestry human. Calling warrior. Peaceable. Pronouns she. }
  Initially Assert willing(una, party). Initially Set hire(una) to 6.
  Passage track "the track" is path between ford and mouth.
  Passage way_in`)), read: unknown[] = [];
    t.journey.coin(12);
    for (const step of ['lane,t__ford', 'track,t__mouth', 'track,t__ford', 'lane,t__green', 'mill_door,t__mill']) {
      await t.perform(`go(t__${step})`); read.push(page(t)[1]);
    }
    const help = (who: string) => `Your aim's fight is beyond you alone: ask ${who}, to go with you.`;
    const una = help('Una, at the ford'), hob = help('Hob, at the green');
    expect(read).toEqual([una, una, una, hob, hob]);
  }, 60000);
  // As it is of a fight they would likely win: led to, though they could fall in it.
  it('leads on to one that is not beyond them', async () => {
    const t = await start(row(12, grist).replace('Species troll. Level 6.', 'Species goblin. Level 1.'));
    await t.perform('go(t__lane,t__mouth)');
    expect(page(t)).toEqual([['To the adit'], undefined]);
  }, 60000);
});

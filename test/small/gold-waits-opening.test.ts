import { describe, expect, it } from 'bun:test';
import { LedAgain } from '../../src/presentation/led-again';
import { Tiny } from '../support/tiny';

// A place that opens only at its hour is waited for (OR-10561). Following the gold at Sixways while the Lull was shut,
// a life had gone from the inn to the stone and back to the inn a third time, and never sat down by the stone: an act
// that lasts until an opening was read as bringing nothing about. Read of what the act requires (it is done only while
// the place is shut) against what the aim waits on, or against what the way to its place opens by; never of its words.
// Sixways itself is walked by its gold in test/features/world/the-town-leads-out.pin.
const shore = `
  Place shore "Ness" is settlement.
  Place quay "the quay" is room within shore outdoors.
  Place inn "the inn" is room within shore indoors.
  Place sands "the sands' edge" is room within shore outdoors.
  Place isle "the isle" is room outdoors.
  Passage door "the inn's door" is door between quay and inn.
  Passage slip "the slip" is path between quay and sands.
  Passage causeway "the causeway" is path between sands and isle taking 10 minutes
    opening when hour(clock) >= 4 and hour(clock) < 10 "The sea is over the causeway.".
  Company party "You" of 1 at quay.
  Relation landed(group).
  Rule lands when at(party, isle) and not landed(party) { Assert landed(party). }
  Action ebb(actor: group) "Sit on the wall until the ebb" {
    Requires able(actor) and at(actor, sands) and not (hour(clock) >= 4 and hour(clock) < 10).
    Time until hour 4.
    Result "The sea draws off the stones.".
  }
  Objective cross when not landed(party) toward TOWARD "Cross to the isle.".
  Goal false.`;
const noon = async (toward: string, kyr = shore) => {
  const t = await Tiny.start(kyr.replace('TOWARD', toward), { horizon: [] });
  return (await t.play('=12:00')).follow('cross');
};
// The one row led in gold taken, turn by turn, until the aim is met or nothing is gold.
const followed = async (t: Tiny, most = 10) => {
  const acts: string[] = [];
  for (let i = 0; i < most && t.gold.length; i++) {
    const [act] = t.gold;
    acts.push(act!.label);
    await t.perform(act!.command ?? act!.choice);
  }
  return acts;
};
describe('an aim whose place opens only at its hour', () => {
  it('leads to where the opening is waited for, sits it out, and goes on in by the way it opens', async () => {
    const t = await noon('isle');
    expect(await followed(t)).toEqual(['To the sands\' edge', 'Sit on the wall until the ebb', 'To the isle']);
    expect(t.where()).toBe('t__isle');
  }, 30000);
  // As at Sixways, whose aim names the inn and the stone: gold had gone from the one to the other and back.
  it('goes by the other place its author names once, and then waits where the opening is waited for', async () => {
    const t = await noon('inn, sands', shore.replace('at(party, isle) and not landed', 'at(party, isle) and hour(clock) >= 4 '
      + 'and hour(clock) < 10 and not landed'));
    expect((await followed(t)).slice(0, 3)).toEqual(['To the inn', 'To the sands\' edge',
      'Sit on the wall until the ebb']);
  }, 30000);
  // And at Sixways, where the aim is to ask the innkeeper what the valley is like, and the valley's opening would end
  // it too: she is asked, and the week is not sat out at the stone first.
  it('asks whoever its author names before it waits for the hour that would meet it too', async () => {
    const t = await noon('inn, hild', shore.replace('  Objective cross when not landed(party)', `
      Person hild "Hild" at inn { Role "an innkeeper". Ancestry human. Peaceable. }
      Entity isle_told: fact "the isle is dry at the ebb".
      Topic hild_isle with hild "Ask Hild about the isle" when true once { Says "'Dry at the ebb,' says Hild.". On discuss { Assert knows(actor, isle_told). } }
      Objective cross when not (hour(clock) >= 4 and hour(clock) < 10) and not knows(party, isle_told)`));
    expect((await followed(t)).slice(0, 2)).toEqual(['To the inn', 'Talk to Hild']);
    expect(t.where()).toBe('t__inn');
  }, 30000);
  it('says what keeps its way shut, in the way\'s own words, where nothing there waits it out', async () => {
    const t = await noon('isle', shore.replace(/ {2}Action ebb[^}]*}\n/, ''));
    expect(await followed(t)).toEqual(['To the sands\' edge']);
    expect(t.glance.continuance).toEqual({ kind: 'frontier',
      said: 'The way toward the isle is shut now. The sea is over the causeway.' });
  }, 30000);
  it('goes straight over while it is open', async () => {
    const t = (await (await Tiny.start(shore.replace('TOWARD', 'isle'), { horizon: [], unread: true })).play('=5:00')).follow('cross');
    expect(await followed(t)).toEqual(['To the sands\' edge', 'To the isle']);
  }, 30000);
});
// What an aim wants given on a day that no one brings sooner (OR-10722). In Ammerlin the Finding is heard on the
// seventh day, and from the first the gold had led to the empty Moot Hall, said there that nothing could be done, and
// led back to it from wherever the company went: twelve times in a hundred and sixty moves.
const hearing = `
  Place town "Holm" is settlement.
  Place yard "the yard" is room within town outdoors.
  Place hall "the hall" is room within town indoors.
  Passage door "the hall's door" is door between yard and hall.
  Company party "You" of 1 at yard.
  Relation sitting(place). Relation heard(group). Measure sits(place). Initially Set sits(hall) to 336.
  Rule sit when watch(clock) >= sits(hall) and not sitting(hall) { Assert sitting(hall). }
  Action speak(actor: group) "Rise and speak" {
    Requires able(actor) and at(actor, hall) and sitting(hall).
    Time 1.
    On success { Assert heard(actor). }
    Result "You speak.".
  }
  Objective plead when not heard(party) toward hall "Speak before the hall.".
  Goal false.`;
describe('an aim that waits for its day', () => {
  it('says how long, and leads to its place on the day and not before', async () => {
    const t = await Tiny.start(hearing, { horizon: [], follow: 'plead' });
    expect(t.gold).toEqual([]);
    expect(t.glance.continuance).toEqual({ kind: 'frontier', said: 'Your aim waits for its day, in 2 days.', need: true });
    await t.play('=+300');
    expect(await followed(t)).toEqual(['To the hall']);
    await t.play('=+40');
    expect(await followed(t)).toEqual(['Rise and speak']);
  }, 30000);
  // Seven days off, the page at the head of the Stair had no row: the way down into the city, never been to, was the
  // aim's, and was dropped with it (OR-12375). It is a way like any other till it is taken, and then the time is waited
  // out.
  it('leads by its own place while that is new, plain, and with nothing else to do waits the time out', async () => {
    const t = await Tiny.start(hearing, { horizon: ['needs'], follow: 'plead' });
    const rows = () => t.glance.acts.map(a => [a.label, a.why, !!a.continues]);
    expect(rows()).toEqual([['To the hall', 'unvisited', false]]);
    await t.play('To the hall', 'To the yard');
    expect(rows()).toEqual([['Wait until dark', 'night', false], ['To the hall', 'way', false]]);
  }, 30000);
  // Beside anything else to do it is not waited: a hand-line to be rigged on a guide-rope, and other work held, had
  // been passed over for the wait, night and day by turns.
  it('waits nothing out where there is an act to do here, or another aim to take up', async () => {
    const bell = `Relation rung(place). Action ring(actor: group, site: place) "Ring the handbell" {
      Requires able(actor) and at(actor, site) and at(actor, yard) and not rung(site). Time 1.
      On success { Assert rung(site). } Result "It rings.". }
    Goal false.`;
    const other = `Place shed "the shed" is room within town indoors.
    Passage gap "the gap" is path between yard and shed. Item comb "a horn comb" is torch at shed.
    Objective fetch when not carries(party, comb) toward comb "Bring the comb.".
    Goal false.`;
    for (const [more, row] of [[bell, 'Ring the handbell'], [other, 'Resolve to bring the comb']] as const) {
      const t = await Tiny.start(hearing.replace('Goal false.', more), { horizon: ['needs'], follow: 'plead' });
      const rows = () => t.glance.offer!.primary.map(o => o.label);
      for (let n = 0; n < 8 && (t.where() !== 't__yard' || rows()[0]!.startsWith('To ')); n++) {
        await t.play(t.where() === 't__yard' ? rows()[0]! : 'To the yard');
      }
      expect(rows()[0]).toBe(row);
      expect(rows().filter(r => r.startsWith('Wait'))).toEqual([]);
    }
  }, 30000);
  // Each wait brings the day nearer, though nothing else comes of it, and is no round (OR-417): the same row led at the
  // same place again is led with more of the story gone by (LedAgain.mark).
  it('is waited out by the page alone, day by day, till its place leads', async () => {
    const t = await Tiny.start(hearing.replace('to 336', 'to 1008'), { horizon: [], follow: 'plead' });
    const led: string[] = [], marks = new Set<string>();
    for (let n = 0; n < 40 && !(n > 4 && t.where() === 't__hall'); n++) {
      const [act] = t.glance.acts;
      led.push(`[${act!.why}] ${act!.label}`);
      marks.add(`${led.at(-1)} ${LedAgain.of(t.campaign).mark}`);
      await t.perform(act!.command!);
    }
    expect(led.slice(0, 4)).toEqual(['[unvisited] To the hall', '[way] To the yard', '[night] Wait until dark',
      '[night] Wait until first light']);
    expect(led.slice(-3)).toEqual(['[night] Wait an hour', '[night] Wait an hour', '[named] To the hall']);
    expect(marks.size).toBe(led.length);
  }, 30000);
  // Come to on the morning of the day, the hall had said to wait till noon; and past noon the gold had gone all round
  // the Ward and never back, for the hall had stopped the aim there, till the sitting was over.
  it('leads back to its place once its hour has come, though the company had been there too soon', async () => {
    const far = hearing.replace('  Company party', `  Place lane "the lane" is room within town outdoors.
  Passage out "the long way" is path between yard and lane taking 2 hours.
  Company party`);
    const t = await Tiny.start(far, { horizon: [], follow: 'plead' }), golds: string[][] = [];
    await t.play('=+300');
    for (const way of ['To the hall', 'To the yard', 'To the lane', 'To the yard', 'To the lane', 'To the yard']) {
      golds.push(t.gold.map(a => a.label));
      await t.play(way);
    }
    expect(golds).toEqual([['To the hall'], [], [], [], [], ['To the hall']]);
    expect(t.gold.map(a => a.label)).toEqual(['To the hall']);
  }, 30000);
  // Where someone can open it sooner, its place is gone to as ever.
  it('leads there from the first where an act opens it too', async () => {
    const t = await Tiny.start(hearing.replace('Objective plead', `Action call_it(actor: group) "Call them to sit" {
      Requires able(actor) and at(actor, hall) and not sitting(hall).
      Time 1. On success { Assert sitting(hall). } Result "They sit.".
    }
    Objective plead`), { horizon: [], follow: 'plead' });
    expect(t.gold.map(a => a.label)).toEqual(['To the hall']);
  }, 30000);
});

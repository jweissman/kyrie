import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// Somebody sent to find the company (data/rules/messengers.kyr; the owner, 27 December; OR-12577), proved of a carter's
// boy with a bill, so that it is nobody's story: a rule of the story's says that something has been heard, and the
// rest is the rules'. He is a real person on a real road, he comes as the company wakes in a bed in a town, he asks
// what he was sent to ask, and what he is told is kept for whoever sent him. The College's own is test/college.
const country = `
  Place town "Ashby" is settlement.
  Place road "the hill road" is region outdoors.
  Place lane "the lane" is room within town outdoors.
  Place taproom "the taproom" is room within town indoors.
  Place loft "the loft" is room within town indoors.
  Passage track "the track" is road between lane and road.
  Passage door "the door" is door between lane and taproom.
  Passage stair "the stair" is steps between taproom and loft.
  Person wat "Wat" at taproom { Role "the innkeeper". Ancestry human. Peaceable. }
  Entity bed: service "a bed". Initially Assert offers(wat, bed). Initially Assert serviceOf(bed, lodging). Initially Set fee(bed) to 1.
  Entity guild: place "the Carters' Hall".
  Person lad "Tam" nowhere { Role "a carter's boy". Ancestry human. Peaceable. Arrives "A boy comes in with a bill in his hand.". }
  Initially Assert speaksFor(lad, guild). Initially Assert comesBy(lad, road). Initially Set rides(lad) to 12.
  Relation owing(group).
  Rule heard when owing(party) and not sentTo(lad, party) { Assert sentTo(lad, party). }
  Topic bill with lad "Tam asks for your answer" when addressed(lad, actor) and not replied(lad, ?a) once {
    Says "'Will you pay it?' says Tam. 'Yes, no or later?'".
  }
  Topic pays with lad "Say yes" answering bill when true { Says "'Good,' says Tam.". On discuss { Assert replied(lad, said_yes). } }
  Topic refuses with lad "Say no" answering bill when true { Says "'I thought so,' says Tam.". On discuss { Assert replied(lad, said_no). } }
  Company party "You" of 1 at taproom. Initially Set quantity(party, gold) to 20. Initially Set quantity(party, rations) to 9.
  Goal false.`;
const packs = ['needs', 'care', 'services', 'conflict', 'people', 'inhabitants', 'messengers'];
class Sent {
  static async start(more = '') {
    const t = await Tiny.start(country.replace('Goal false.', `${more} Goal false.`),
      { horizon: packs, party: [{ name: 'Aud', raceId: 'human', classId: 'warrior' }] as never });
    return new Sent(t);
  }
  constructor(readonly t: Tiny) {}
  get lad() { return this.t.world.one('at', 't__lad'); }
  holds(name: string, ...args: string[]) { return this.t.world.test({ kind: 'call', name, args }); }
  replied() { return this.t.world.one('replied', 't__lad'); }
  get told() { return this.t.journey.taken.at(-1)!.page; }
}

describe('somebody sent to find the company', () => {
  it('is nowhere until something is heard, rides, and is there as the company wakes in a bed', async () => {
    const s = await Sent.start();
    await s.t.play('=22:00', 'Take a bed');
    expect(s.lad).toBeUndefined();
    s.t.campaign.commitWorld(s.t.world.apply([{ kind: 'assert', call: { kind: 'call', name: 't__owing', args: ['party'] } }]));
    await s.t.play('=9:00');
    expect(s.lad).toBeUndefined();
    await s.t.play('=12:00');
    expect(s.lad).toBe('t__road');
    await s.t.play('=22:00', 'Take a bed');
    expect(s.lad).toBe('t__taproom');
    expect(s.told).toContain('A boy comes in with a bill in his hand.');
    expect(s.told).toContain("'Will you pay it?' says Tam.");
    expect(s.holds('asks', 't__lad', 'party')).toBe(true);
    await s.t.play('Say no');
    // He has what he came for, and goes the same minute.
    expect([s.replied(), s.lad, s.holds('errandDone', 't__lad')]).toEqual(['said_no', undefined, true]);
    await s.t.play('=22:00', 'Take a bed');
    expect(s.lad).toBeUndefined();
  });
  it('comes to a room of the company\'s own, and calls on nobody who sleeps in the open', async () => {
    const s = await Sent.start('Initially Assert owing(party). Initially Assert keepsRoom(party, loft).');
    await s.t.play('To the lane', '=22:00', 'To the taproom', 'To the loft', '=until watch(clock) >= 96', 'Sleep in your own');
    expect(s.lad).toBe('t__loft');
    const out = await Sent.start('Place heath "the heath" is region outdoors. Passage path "the path" is path between lane and heath. Initially Assert owing(party).');
    await out.t.play('To the lane', 'To the heath', '=22:00', 'Make camp');
    expect([out.lad, out.holds('calledOn', 't__lad', 'party')]).toEqual(['t__road', false]);
  });
  it('speaks to the company that comes on him, and takes home that it had no answer, after a day of none', async () => {
    const s = await Sent.start('Initially Assert owing(party).');
    await s.t.play('To the lane', '=12:00', 'To the hill road');
    expect(s.told).toContain("'Will you pay it?' says Tam.");
    await s.t.play('Take your leave', 'To the lane', '=+138');
    expect(s.replied()).toBeUndefined();
    await s.t.play('=+12');
    expect([s.replied(), s.lad, s.holds('asks', 't__lad', 'party')]).toEqual(['said_nothing', undefined, false]);
  });
  it('is called back before he finds it, and asks nothing', async () => {
    const s = await Sent.start('Relation settledUp(group). Initially Assert owing(party). Rule let_off when settledUp(party) and speaksFor(?m, guild) { Assert recalled(?m). }');
    await s.t.play('=12:00');
    expect(s.lad).toBe('t__road');
    s.t.campaign.commitWorld(s.t.world.apply([{ kind: 'assert', call: { kind: 'call', name: 't__settledUp', args: ['party'] } }]));
    await s.t.play('=22:00', 'Take a bed');
    expect([s.lad, s.holds('errandDone', 't__lad'), s.replied()]).toEqual([undefined, true, undefined]);
  });
  it('knows the company by the greatest of what it has put down', async () => {
    const s = await Sent.start(`Place fold "the fold" is region outdoors.
      Person rat "a rat" at fold { Role "a rat". Species rat. Level 1. }
      Person bear "a bear" at fold { Role "a bear". Species bear. Level 4. }`);
    const put = (...g: string[]) => s.t.campaign.commitWorld(s.t.world.apply(g.map(x =>
      ({ kind: 'assert' as const, call: { kind: 'call' as const, name: 'felled', args: ['party', x] } }))));
    expect(s.holds('knownFor', 'party', 't__rat')).toBe(false);
    put('t__rat');
    expect(s.holds('knownFor', 'party', 't__rat')).toBe(true);
    put('t__bear');
    expect([s.holds('knownFor', 'party', 't__rat'), s.holds('knownFor', 'party', 't__bear')]).toEqual([false, true]);
  });
});

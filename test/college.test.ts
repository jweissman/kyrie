import { describe, expect, it } from 'bun:test';
import { Journey } from '../src/session/journey';

// The royal messenger, and the College she rides for (the owner, 27 December: "a royal messenger that can be sent to
// your safe-house once your reach level five and invites you to come to the college at Dun Ri as a lecturer";
// OR-12577), played by the labels a player sees. A company with a warrior of the fifth level, an inn, a room over it,
// an old mine, a bear in a fold, and Dun Rìerdan a day up the road (test/fixtures/college). What a messenger is by the
// rules alone is test/small/messengers; the drawn city's College is test/dun-rierdan.
const tried = (label: string) => new RegExp(label);
class Called {
  static readonly road = ['?To the lane', 'To the north march', 'To the bell square', 'Into the Tower of Doors'];
  static async start(...facts: [string, ...string[]][]) {
    const c = new Called(await Journey.start('test/fixtures/college/college.campaign.json', 'college'));
    c.assert(...facts);
    return c;
  }
  // As the messenger finds it, on the morning after a night at the inn: the fifth, or, already on her way as it is
  // begun, the first.
  static async found(evening: string, ...facts: [string, ...string[]][]) {
    const c = await this.start(...facts);
    if (evening === '21:00') {
      c.assert(['sentTo', 'rider__rider', 'party']);
      c.j.campaign.commitWorld(c.world.apply([{ kind: 'set', call: { kind: 'call', name: 'messageBy',
        args: ['rider__rider'] }, value: { kind: 'number', value: 1 } }]));
    }
    await c.j.play(`==${evening}`, 'To the taproom', 'Take a bed');
    return c;
  }
  constructor(readonly j: Journey) {}
  get world() { return this.j.campaign.world; }
  get page() { return this.j.taken.at(-1)!.page; }
  at(who: string) { return this.world.one('at', who); }
  holds(name: string, ...args: string[]) { return this.world.test({ kind: 'call', name, args }); }
  assert(...facts: [string, ...string[]][]) {
    this.j.campaign.commitWorld(this.world.apply(facts.map(([name, ...args]) =>
      ({ kind: 'assert' as const, call: { kind: 'call' as const, name, args } }))));
  }
  regard(who: string) { return this.world.number({ kind: 'call', name: 'standingWith', args: [who, 'party'] }); }
  labels() { return this.j.choices().map(c => c.label); }
  // The hall by daylight, the Master having spoken.
  async hall() { await this.j.play(...Called.road, 'To the lecture hall'); return this.page; }
  // A lecture, its die set aside: whichever way it went, what the page told of it.
  async lecture(label: string) {
    await this.j.play(label);
    return { told: this.page, well: this.holds('college__lecturedOn', 'party', '?x') };
  }
}
const bear: [string, ...string[]] = ['felled', 'party', 'country__bear'];

describe('a messenger from the College of Dun Rì', () => {
  it('comes as the company wakes, says who sent her and why, and waits', async () => {
    const c = await Called.found('day 5 21:00', bear);
    expect(c.page).toContain('‘Which of you put down a brown bear?’ somebody asks. A king’s messenger comes in, mud to');
    expect(c.page).toContain('‘Angharad Bevan, from Dun Rìerdan,’ she says. ‘The College of Dun Rì teaches the wild '
      + 'country, and nobody in it has been there, so it asks if you will come and lecture.');
    expect(c.at('rider__rider')).toBe('country__taproom');
    await c.j.play('Take your leave', '=+3');
    expect(c.at('rider__rider')).toBe('country__taproom');
    await c.j.play('Talk to Angharad Bevan', 'Ask her what sort of college it is');
    expect(c.page).toContain('Idwal Prothero was against it');
  });
  it('is told nothing of a company\'s first days, nor sent to one with nobody of the fifth level', async () => {
    const c = await Called.start();
    await c.j.play('==day 2 23:00');
    expect(c.world.related('sentTo')).toEqual([]);
    await c.j.play('==day 3 9:00');
    expect(c.world.related('sentTo').map(r => r.args)).toEqual([['rider__rider', 'party']]);
    const green = new Called(await Journey.start('test/fixtures/college/college.campaign.json', 'college',
      { party: [{ name: 'Aud', raceId: 'human', classId: 'warrior', level: 4 }] as never }));
    await green.j.play('==day 4 9:00');
    expect(green.world.related('sentTo')).toEqual([]);
    // Which the College says to it, if it comes.
    expect(await green.hall()).toContain('When you have been about in it a while, come back');
    expect(green.labels().filter(l => /^Lecture/.test(l))).toEqual([]);
  });
  it('is told yes: the room is ready, the hall is had, and a doctor has a question', async () => {
    const c = await Called.found('21:00', bear);
    await c.j.play('Tell her you will come');
    expect(c.page).toContain('Ask at Dun Rìerdan for the Tower of Doors');
    expect(c.at('rider__rider')).toBeUndefined();
    await c.j.play(...Called.road);
    expect(c.page).toContain('Come early');
    await c.j.play('To the lecture hall');
    expect(c.page).toContain('‘You came,’ says Morfudd Vaughan');
    expect(c.holds('keepsRoom', 'party', 'college__guest')).toBe(true);
    const coin = c.world.number({ kind: 'call', name: 'quantity', args: ['party', 'gold'] });
    const { told, well } = await c.lecture('Lecture on your fight with a brown bear');
    expect(told).toMatch(well ? tried('Half way through it the pens stop\\. The hall stamps its feet, which is how it claps')
      : tried('give away the end at the beginning.*The hall says thank you, all together'));
    expect(told).toContain('‘What was the quarrel,’ he says, ‘before you came?’');
    expect(c.world.number({ kind: 'call', name: 'quantity', args: ['party', 'gold'] })).toBe(coin + (well ? 10 : 5));
    await c.j.play('Say that you do not know');
    expect(c.page).toContain('‘There are forty books on this, and not one of them says that.’');
    expect(c.regard('college__prothero')).toBe(1);
    // Once a day, and Nia is waiting below.
    expect(c.labels().filter(l => /^Lecture/.test(l))).toEqual([]);
    await c.j.play('To the foot of the Tower');
    expect(c.page).toContain('‘Did you leave anything out?’ says Nia');
    await c.j.play('Tell her that you did$', 'To the room over the tower door', '==21:00', 'Sleep in your own room');
    // Home by then, having ridden two days: and tomorrow there is another lecture in it, if there is anything to tell.
    await c.j.play('==+150', 'To the foot of the Tower', 'Talk to Angharad Bevan');
    expect(c.page).toContain('‘You found it, then,’');
  });
  it('is told no, and the College remembers it, and asks again', async () => {
    const c = await Called.found('21:00', ['been', 'party', 'country__adit']);
    await c.j.play('Tell her no', ...Called.road);
    expect(c.page).toContain('Somebody has written ‘perhaps’ after it');
    await c.j.play('To the lecture hall');
    expect(c.page).toContain('‘You said no,’ says Morfudd Vaughan');
    expect(c.holds('keepsRoom', 'party', 'college__guest')).toBe(false);
    await c.j.play('Talk to Idwal Prothero');
    expect(c.page).toContain('‘I have been quoting you.’');
    // A place gone into, drawn as far as the company went.
    const { told, well } = await c.lecture('Lecture on the old mine');
    expect(told).toMatch(well ? tried('leave the rest of the board empty') : tried('rub out a passage'));
    expect(told).toContain('‘Would you send one of these in there?’ he says');
    await c.j.play('Say that you would$');
    expect(c.page).toMatch(/Every hand in the second row goes up.*‘The room over the door is yours/);
    expect(c.holds('keepsRoom', 'party', 'college__guest')).toBe(true);
  });
  it('is told later; and a company with nothing to tell of but the road tells of that', async () => {
    const c = await Called.found('21:00');
    expect(c.page).not.toContain('Which of you put down');
    await c.j.play('Tell her later', ...Called.road);
    expect(c.page).toContain('Where the day should be, it says ‘later’');
    await c.j.play('To the lecture hall');
    expect(c.page).toContain('‘Later, you said,’ says Morfudd Vaughan');
    expect(c.labels().filter(l => /^Lecture/.test(l)).map(l => l.replace(/ · .*/, ''))).toEqual(['Lecture on the road you came by']);
    const { told } = await c.lecture('Lecture on the road you came by');
    expect(told).toContain('that a carter could not?’');
    await c.j.play('Say that no carter was asked');
    expect(c.page).toContain('‘One will be,’ says Morfudd Vaughan, writing');
  });
  it('is called back where the company has come of itself; and what it did in a town may be told', async () => {
    const c = await Called.start(['noised', 'rider__invited', 'country__town', 'inn_talk']);
    await c.j.play('==day 3 10:00', ...Called.road);
    expect(c.page).toContain('‘Idwal Prothero, on bears, out of three books.’');
    await c.j.play('To the lecture hall');
    expect(c.page).toContain('‘There is a messenger out looking for you,’');
    await c.j.play('=+3');
    expect(c.holds('recalled', 'rider__rider')).toBe(true);
    const { told, well } = await c.lecture('Lecture on your time at Ashby');
    expect(told).toMatch(/with the names changed/);
    await c.j.play('Say that nobody did');
    expect(c.page).toContain('‘They stand about and hope.’');
    // Told of in the inns after, where the doctors stayed to the end of it.
    expect(c.holds('noised', 'college__lecture_word', 'country__city', 'inn_talk')).toBe(well);
    await c.j.play('==+300');
    expect(c.at('rider__rider')).toBe('college__towerfoot');
  });
});

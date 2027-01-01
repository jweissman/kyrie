import { describe, expect, it } from 'bun:test';
import { type Predicate, ModuleWriter, World } from 'kyr-lang';
import { ClockAhead } from '../../src/process/clock-ahead';
import { Tiny } from '../support/tiny';

// An aim that nothing but time brings to its end is said to wait, and until when, by whatever measure its story counts
// its days (OR-11706; AimWaits.ahead). Wrayford counts them at each dawn since the company came, and its captain comes
// at dusk on the third; the page had said that what the aim waits on is still to be found. Each count below is a
// story's own: a dawn's, an evening's.
const lost = 'Nothing here bears on your aim now: what it waits on is still to be found.';
const city = `
  Place city "Wrayford" is settlement.
  Place cross "the market cross" is room within city outdoors.
  Place lane "the lane" is room within city outdoors.
  Place nowhere "nowhere" is room outdoors.
  Passage corner "the corner" is path between cross and lane.
  Person sefton "the captain" at nowhere { Role "the lord's captain". Ancestry human. Peaceable. }
  Company party "You" of 1 at cross.
  Measure dawns(place). Relation dawned(place). Relation come(place). Relation asked(group). Relation mended(place).
  Initially Set dawns(city) to 1.
  Rule dawn when hour(clock) == 6 and not dawned(city) { Increase dawns(city) by 1. Assert dawned(city). }
  Rule day when hour(clock) != 6 and dawned(city) { Retract dawned(city). }
  Query dusk() means dawns(city) == 3 and hour(clock) >= 19 or dawns(city) >= 4.
  Rule comes when dusk() and not come(city) { Assert come(city). Assert at(sefton, cross). }
  Entity question: fact "She asks whether the city is in rebellion.".
  Topic hears with sefton "Ask the captain what she means to do" when true once { Says "'To find out,' says she.".
    On discuss { Assert knows(actor, question). } }
  WAYS
  Objective captain when not come(city) and not knows(party, question) ENDS "The captain comes at dusk on the third day.".
  Goal false.`;
const start = async (ways = '', ends = '') => (await Tiny.start(city.replace('WAYS', ways).replace('ENDS', ends),
  { horizon: ['inhabitants', 'probing', 'belongings'] })).follow('captain');
describe('an aim that waits for a day its story counts', () => {
  it('says how many days, then until what hour, and the same from the next street', async () => {
    const t = await start();
    expect(t.glance.need).toContain('Your aim waits for its day, in 2 days.');
    await t.perform('go(t__corner,t__lane)');
    expect(t.glance.need).toContain('Your aim waits for its day, in 2 days.');
    await t.play('=+288');
    expect(t.glance.need?.join(' ')).toMatch(/Your aim waits until 7:00 p\.m\., 1\d hours.* from now\./);
  }, 30000);
  // Eleven hours to an evening of the Lull's, its green had shown a ribbon and a talk, and a dozen doors only under Go…
  // (OR-11106): a way never taken follows what is here, plain, while the four have room; one gone along does not.
  it('shows one way never taken after what is here, and none once all are been along', async () => {
    const t = await start(`Action ring(actor: group, site: place) "Ring the cracked bell" {
      Requires able(actor) and at(actor, site) and at(actor, cross). On success { Assert mended(city). } }`);
    const rows = () => t.glance.acts.map(a => `${a.label}${a.continues ? ' gold' : ''}`);
    expect(rows()).toEqual(['Ring the cracked bell', 'To the lane']);
    await t.play('To the lane', 'To the market cross');
    expect(rows()).toEqual(['Ring the cracked bell']);
  }, 30000);
  // Another story's days are not run to find this one's (OR-11799): a fair that shows wherever the company stands, and
  // a coach that carries it off, had come in by the one word that the captain's rule asks where the company is.
  it('is reckoned by its own story alone, whatever other stories do with the company', async () => {
    const t = await start(`Measure shows(place).
      Rule coach when shows(city) >= 9 and at(party, lane) { Retract at(party, lane). Assert at(party, cross). }
      Rule fair when hour(clock) == 20 and at(party, cross) { Increase shows(city) by 1. }
      Rule stays when come(city) and at(party, lane) { Increase dawns(city) by 1. }`);
    const at = { module: t.campaign.world.module, playerActor: 'party' };
    const rules = ClockAhead.turning(at, [ModuleWriter.call('t__come', 't__city')]).rules;
    expect(rules.map(r => r.id).sort()).toEqual(['t__comes', 't__dawn', 't__day', 't__stays']);
    expect(t.glance.need).toContain('Your aim waits for its day, in 2 days.');
  }, 30000);
  // A debt to be paid, on the first page of a life in debt, was looked for in the purse by a thousand rules for a
  // fortnight of hours: twelve seconds, since any rule that ever pays the company was run (OR-13420). An hour fills no
  // purse here, whatever a rule may pay by the clock.
  it('is never looked for in the company\'s purse, whatever pays it by the hour', async () => {
    const t = await start(`Rule alms when hour(clock) == 8 and at(party, cross) { Increase quantity(party, gold) by 1. }`);
    const at = { module: t.campaign.world.module, playerActor: 'party' };
    const purse: Predicate = { kind: 'compare', operator: '>=', left: ModuleWriter.call('quantity', 'party', 'gold'),
      right: ModuleWriter.number(50) };
    expect(at.module.rules!.map(r => r.id)).toContain('t__alms');
    expect(ClockAhead.turning(at, [purse])).toEqual({ rules: [], clocked: false });
  }, 30000);
  // Six ways for a story to end had each run seven hundred rules on for a fortnight: eight seconds, as a company came
  // to its first inn (OR-13904). What the same rules turn is run together, and a rule that does not hold is asked again
  // only once something it reads is written.
  it('runs what the same rules turn once, and asks a rule again only as what it reads is written', async () => {
    const t = await start(`Relation hung(place). Rule slack when come(city) and mended(city) and hour(clock) == 6 { Assert dawned(city). }`);
    const at = t.campaign, { module } = at.world;
    const want = (name: string): Predicate => ModuleWriter.call(name, 't__city');
    const asks = ['t__come', 't__mended', 't__hung'].map(want).map(w => ({ want: w, turned: [w, want('t__come')] }));
    const slack = module.rules!.find(r => r.id === 't__slack')!.when, test = World.prototype.test;
    let asked = 0;
    World.prototype.test = function (this: World, p: Predicate, b?: Record<string, string>) {
      asked += Number(p === slack);
      return test.call(this, p, b);
    };
    try {
      const soonest = ClockAhead.soonest(at, asks);
      expect(soonest).toBe(ClockAhead.first(at, [want('t__come')])!);
      expect(asked).toBeLessThan(40);
      expect(ClockAhead.soonest(at, asks, soonest)).toBeUndefined();
    } finally { World.prototype.test = test; }
  }, 30000);
  // The spring tide is no day to wait for where a gate is to be mended before it.
  it('is not said to wait where something to be done would end it too', async () => {
    const t = await start(`Kind timber "a plank" is gear. Item plank "the plank" is timber at lane.
      Action mend(actor: group, site: place) "Mend the gate" {
        Requires able(actor) and at(actor, site) and carries(actor, plank).
        On success { Assert mended(city). } }`, 'and not mended(city)');
    expect(t.glance.need).toContain(lost);
  }, 30000);
  // An aim toward the company itself waits by its author's word (doc/dev/authoring.md): said to, where no day can be
  // reckoned for it (a letter that comes when it comes), and nowhere is led to for it.
  it('is said to wait where its author has it toward the company, with no day to be reckoned', async () => {
    const t = await Tiny.start(`Place green "the green" is room outdoors. Company party "You" of 1 at green.
      Relation answered(group).
      Objective letter when not answered(party) toward party "Wait for the answer to your letter.". Goal false.`, { horizon: [] });
    t.follow('letter');
    expect([t.glance.need, t.gold]).toEqual([['Your aim waits: there is nothing to do for it yet.'], []]);
  }, 30000);
  // The Still Hours' day ends at nine, and an aim of its day waits for no nine o'clock: its end is that Edda is told
  // (OR-12041; the guard an aim is held under had been read for its end).
  it('is not said to wait for the hour that only shuts it, where its author says what ends it', async () => {
    const aim = (ends: string) => Tiny.start(`Place green "the green" is room outdoors. Company party "You" of 1 at green.
      Place step "the step" is room outdoors. Relation told(group). Query night() means hour(clock) >= 21.
      Objective truth when not night() ${ends} "Tell Edda how he went.". Goal false.`, { horizon: [] });
    const said = async (ends: string) => (await aim(ends)).follow('truth').glance.need?.join(' ') ?? '';
    expect(await said('until night()')).toContain('Your aim waits until 9:00 p.m.');
    expect(await said('until told(party)')).not.toContain('Your aim waits');
  }, 30000);
  // The Lull's Working Day waits on two of its nights, and its people lie down in the evening.
  it('says the hour an act for it can be done here, where only the hour keeps it', async () => {
    const t = await Tiny.start(`Place green "the green" is room outdoors. Company party "You" of 1 at green.
      Measure nights(group). Query evening() means hour(clock) >= 19.
      Action lie(actor: group, site: place) "Lie down, hands open" {
        Requires able(actor) and at(actor, site) and evening(). Time 60. On success { Increase nights(actor) by 1. }
        Result "It is morning.". }
      Objective working when nights(party) < 2 "The bridge is mended on the third day here.". Goal false.`, { horizon: [] });
    t.follow('working');
    expect(t.glance.need).toContain('Your aim waits until 7:00 p.m., 11 hours from now.');
    await t.play('=19:00');
    expect(t.gold.map(a => a.label)).toEqual(['Lie down, hands open']);
  }, 30000);
  // Somebody told all there is to tell them is not led back to for the day it bears fruit: told of the forged seal, the
  // reeve of a first town had been gold fifteen times in eighty acts, with nothing left to say (OR-176).
  it('is not led back to whoever has been told already, and is to one seen and not told', async () => {
    const t = await Tiny.start(`Place town "Holm" is settlement. Place green "the green" is room within town outdoors.
      Place lane "the lane" is room within town outdoors. Passage corner "the corner" is path between green and lane.
      Person reeve "the reeve" at green { Role "the reeve". Ancestry human. Peaceable. }
      Entity forged: fact "The bailiff's seal is a forgery.". Relation reported(group). Relation ended(group).
      Initially Assert established(forged). Initially Assert knows(party, forged).
      Topic report with reeve "Tell the reeve of the seal" when not reported(party) once { Says "'I will write,' says she.".
        On discuss { Assert reported(party). } }
      Rule falls when reported(party) and watch(clock) >= 72 and not ended(party) { Assert ended(party). }
      Objective seal when not ended(party) toward reeve "The seal is a forgery: tell {reeve}.".
      Company party "You" of 1 at green. Goal false.`, { horizon: ['inhabitants', 'probing', 'belongings'] });
    t.follow('seal');
    const led: string[][] = [], read = () => led.push(t.gold.map(a => a.label));
    await t.perform('go(t__corner,t__lane)'); read();
    await t.perform('go(t__corner,t__green)'); read();
    await t.play('Tell the reeve of the seal'); read();
    await t.perform('go(t__corner,t__lane)'); read();
    expect(led).toEqual([['To the green'], ['Talk to the reeve'], [], []]);
    expect(t.glance.need?.join(' ')).toMatch(/^Your aim waits /);
  });
});

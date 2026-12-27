import { describe, expect, it } from 'bun:test';
import { RegionFellows } from '../../src/world/region-fellows';
import { KyrTemplates } from '../../src/world/kyr-template';
import { AimAsked } from '../../src/presentation/aim-asked';
import { Promotion, type Candidate } from '../../src/presentation/promotion';
import { Tiny } from '../support/tiny';
import type { CreatureStore } from '../../src/creature-store';

// A favour (OR-11135; DR-397): somebody who goes with the company asks something of it, wanted by a time, and what is
// answered, or left, comes back hours later. On a small country, an inn, its green, a moor and a mine, with two at the
// green who may be taken on.
class Country {
  static readonly hour = 'Wait an hour';
  // The lines a generated country stages its favours by (data/generation/scenes/fellows.kyrt), as they are written.
  static readonly drawn = KyrTemplates.group(RegionFellows.template, 'favours', {}, 'fellows').join('\n');
  static start(stages: string, seed = 'a', packages: string[] = []): Promise<Tiny> {
    return Tiny.start(`Place inn "the inn" is room. Place green "the green" is room outdoors.
  Place moor "the moor" is room outdoors. Place mine "the mine" is room.
  Passage door "the door" is path between inn and green taking 1 minute.
  Passage lane "the lane" is path between green and moor taking 10 minutes.
  Passage adit "the adit" is path between moor and mine taking 10 minutes.
  Person hob "Hob Ware" at green { Role "a drover". Ancestry human. Calling warrior. Level 2. Peaceable. Pronouns he. }
  Person ansa "Ansa Pell" at green { Role "a carter". Ancestry human. Peaceable. Pronouns she. }
  Person wolves "the wolves" at mine { Role "wolves, thin and bold". Species wolf. Numbers 2. Level 1. }
  Objective seen when not at(party, mine) toward mine "The mine has not been seen.".
  Company party "You" of 1 at green. Initially Set quantity(party, gold) to 9.
  Relation town_room(place, place). Initially Assert town_room(inn, green).
  Action take(actor: group, who: group) "Take {who} on" { Requires able(actor) and at(actor, green) and at(who, green)
      and distinct(actor, who) and not travelsWith(who, actor). Time 1 minute.
    Resolve enlist(who, actor). On success { Assert travelsWith(who, actor). Retract at(who, green). } }
  ${stages}`, { horizon: ['bonds', 'conflict', 'inhabitants', 'belongings', 'care', 'probing', ...packages], seed });
  }
  // The same, with a priestess at the inn who lets a pallet to a company that is weary; or the green to rest on.
  static async abed(brick: string, more = 'Initially Assert weary(party).'): Promise<Tiny> {
    const t = await this.start(`${this.staged(brick)} ${more} Initially Set quantity(party, rations) to 4.
  Person ruth "Ruth Coll" at inn { Role "priestess". Ancestry human. Peaceable. Pronouns she.
    Offers lodging "a pallet by the fire" for 1 coin. }`, 'a', ['services', 'needs']);
    return t.play('Take Hob Ware on', this.hour, 'To the moor', this.hour, 'To the green');
  }
  static hurt(t: Tiny): Tiny {
    const { creatures } = t.campaign as unknown as { creatures: CreatureStore };
    const lease = creatures.acquire([...t.campaign.readout.partyIds]);
    try { lease.creatures[0]!.state.hp = 3; lease.commit(lease.creatures); } finally { lease.release(); }
    t.campaign.refreshProjection();
    return t.look();
  }
  private static staged(brick: string): string {
    return `Stage favour "a favour" of ${brick} at ?here when travelsWith(?who, party)
    and at(party, ?here) and hasStopped(party) and mayAsk(?who) {
    asker bound to ?who.${brick === 'dark-lamp' ? ' green bound to green.' : ''} }`;
  }
  // One favour alone, and Hob Ware an hour along when it is asked.
  static async asked(brick: string, seed = 'a'): Promise<Tiny> {
    const t = await this.start(this.staged(brick), seed);
    return t.play('Take Hob Ware on', this.hour, 'To the moor', this.hour);
  }
  static hours(n: number): string[] { return Array.from({ length: n }, () => this.hour); }
  static along(t: Tiny, who = 'hob'): boolean { return t.journey.holds('travelsWith', who, 'party'); }
  static standing(t: Tiny): number { return t.journey.measure('standingWith', 'hob', 'party'); }
  static fallen(t: Tiny): number {
    const { partyIds, creatures } = t.campaign.readout;
    return creatures.filter(c => partyIds.includes(c.id) && c.state.hp <= 0).length;
  }
  static led(t: Tiny): string[] { return t.glance.acts.map(a => a.label.split(' · ')[0]!); }
  static installed(t: Tiny): string[] { return t.campaign.installed.filter(id => id.includes('favour')); }
}

describe('a companion asks a favour of the company', () => {
  it('is asked where the company stops, once it has been an hour along, and no second within six hours', async () => {
    const t = await Country.start(Country.drawn);
    await t.play('Take Hob Ware on', 'Take Ansa Pell on', 'To the moor');
    expect(Country.installed(t)).toEqual([]);
    await t.play(Country.hour);
    expect(Country.installed(t)).toEqual(['tfavourroad']);
    await t.play('Add six coins', 'To the green', 'To the inn', ...Country.hours(4));
    expect(Country.installed(t)).toEqual(['tfavourroad']);
    await t.play(...Country.hours(3));
    expect(Country.installed(t)).toEqual(['tfavourroad', 'tfavourtown']);
    expect(Country.led(t)[0]).toMatch(/^Go out and hold the ladder for (Hob Ware|Ansa Pell)$/);
  }, 20_000);
  it('stands beside the aim\'s own way on, which leads, and under a danger here', async () => {
    const t = (await Country.asked('black-hand')).follow('seen'), asked = ["Hold Hob Ware's arm, and cut out the bite",
      'Tell Hob Ware to put the glove back'];
    expect(Country.led(t).slice(0, 3)).toEqual(['To the mine', ...asked]);
    expect(t.gold.map(a => a.label)).toEqual(['To the mine']);
    t.journey.put('wolves', 'moor');
    // A fight that should be won before the aim's way past it (DR-424).
    expect(Country.led(t.look())).toEqual(['Attack the wolves', 'To the mine', ...asked]);
  }, 20_000);
  // Hob had asked for his lamp as Thea was to be asked along (s0's warrior): the aim's own step too, and it leads.
  it('is ranked after every step an aim has to take, help to be asked among them, and before another aim', () => {
    const at = (w: keyof typeof Promotion.tiers) => Promotion.tiers[w][0] * 10 + Promotion.tiers[w][1];
    const steps = ['advance', 'bound', 'kin', 'help', 'about', 'named', 'toward'] as const;
    expect(steps.filter(w => at(w) >= at('favour'))).toEqual([]);
    expect(at('favour')).toBeLessThan(at('held'));
  });
  it('a debt paid is settled on the road; one left has a man with an adze behind it', async () => {
    const paid = await Country.asked('tin-bird');
    expect(paid.journey.latest).toContain('I sold him a tin bird');
    await paid.play("Add six coins to Hob Ware's four", ...Country.hours(4));
    expect(paid.journey.latest).toContain('puts a tin bird on the ground between them');
    expect(paid.journey.measure('quantity', 'party', 'gold')).toBe(3);
    const left = await Country.asked('tin-bird');
    await left.play('Tell Hob Ware it is no debt of yours', ...Country.hours(4));
    expect(left.journey.latest).toContain("'You,' he says to Hob Ware.");
    expect(left.campaign.history.some(e => (e.combat?.length ?? 0) > 0)).toBe(true);
  }, 30_000);
  it('a lamp lit brings an old man in; one left dark costs the company whoever asked', async () => {
    const lit = await Country.asked('dark-lamp');
    await lit.play('Go out and hold the ladder for Hob Ware', ...Country.hours(5));
    expect(lit.journey.latest).toContain('He came in by the lamp');
    expect(Country.along(lit)).toBe(true);
    const dark = await Country.asked('dark-lamp');
    await dark.play('Tell Hob Ware there is no time for the lamp', ...Country.hours(5));
    expect(dark.journey.latest).toContain('goes home to bury him');
    expect([Country.along(dark), dark.where('hob')]).toEqual([false, 't__green']);
  }, 30_000);
  it('a bite cut out heals, and one left in kills', async () => {
    const cut = await Country.asked('black-hand');
    await cut.play("Hold Hob Ware's arm, and cut out the bite", ...Country.hours(9));
    expect(cut.journey.latest).toMatch(/shuts it, and shows you|hold a cup in three fingers/);
    const left = await Country.asked('black-hand');
    expect(Country.fallen(left)).toBe(0);
    await left.play('Tell Hob Ware to put the glove back', ...Country.hours(9));
    expect(left.journey.latest).toContain('The glove is still on.');
    expect(Country.fallen(left)).toBe(1);
  }, 30_000);
  // Its two answers had stood beside every page's rows after, fourteen running (the repetition census, 25 December).
  it('is answered wherever whoever asked it is, and stands among the four where it was asked alone', async () => {
    const t = await Country.asked('black-hand'), cut = "Hold Hob Ware's arm, and cut out the bite";
    expect(Country.led(t)).toContain(cut);
    await t.play('To the green');
    expect([Country.led(t).includes(cut), t.journey.offers(cut)]).toEqual([false, true]);
    await t.play(cut, ...Country.hours(9));
    expect(Country.fallen(t)).toBe(0);
  }, 20_000);
  // With two hours left of eight, s7's warrior was led to a rest of six, and whoever had asked died of the bite.
  it('is led before a step that would run past its hour, and before no other', () => {
    const cand = (choice: string, minutes?: number) => ({ choice, command: choice, label: choice, kind: 'act', whys: [],
      order: 0, marks: [], ...minutes ? { minutes } : {} }) as unknown as Candidate;
    const cands = [cand('rest', 360), cand('on', 5), cand('cut'), cand('leave')];
    const asks = (left: number) => new Map(['cut', 'leave'].map(c => [c, { here: false, left }]));
    const led = (choice: string, left: number) => AimAsked.before(asks(left), cands, {
      acts: [Promotion.gild(cands.find(c => c.choice === choice)!)].map(a => ({ ...a, continues: true as const })) });
    expect(led('rest', 120).acts.map(a => [a.choice, !!a.continues])).toEqual([['cut', true], ['leave', false]]);
    expect(led('rest', 400).acts.map(a => a.choice)).toEqual(['rest']);
    expect(led('on', 120).acts.map(a => a.choice)).toEqual(['on']);
    // One that could come to a fight lost is led first all the same, and not in gold, nor is the refusal.
    cands[2]!.marks = [{ kind: 'fight', said: 'Failed, it comes to a fight. Could be lost.', ask: true }];
    expect(led('rest', 120).acts.map(a => [a.choice, !!a.continues])).toEqual([['cut', false], ['leave', false]]);
    expect(led('rest', 120)).toMatchObject({ continuance: { kind: 'led', witness: 'cut' } });
  });
  // A bed is asked for in a talk, whose row says no time: at a shrine by night the one row was the priestess's, for her
  // pallet, and whoever had asked was dead in the morning (OR-12170: three led lives of the site's own four worlds).
  it('is led before a night\'s bed asked for in a talk, and before a rest led where no aim leads', async () => {
    const answers = ["Hold Hob Ware's arm, and cut out the bite", 'Tell Hob Ware to put the glove back'];
    const led = (t: Tiny) => Country.led(t).filter(l => !l.startsWith('Take ')).slice(0, 3);
    const inn = await (await Country.abed('black-hand')).play('To the inn');
    expect(led(inn)).toEqual([...answers, 'Talk to Ruth Coll about a bed']);
    const green = await Country.abed('black-hand', 'Initially Assert restful(green).');
    await green.play('Take Ansa Pell on', ...Country.hours(2));
    expect(led(Country.hurt(green))).toEqual([...answers, 'Rest six hours']);
  }, 30_000);
  // A brick's place is its `home`, which is a word of the shared rules too (home(group, place)): bound to a place, it
  // had renamed theirs, and a second module at that place was refused, the life with it (OR-11164).
  it('leaves the shared rules their words, whatever its sockets are called', async () => {
    const t = await Country.asked('tin-bird'), { relations, entities } = t.campaign.world.module;
    const named = new Set(entities.map(e => e.id));
    expect(relations.some(r => r.name === 'home')).toBe(true);
    expect(relations.filter(r => named.has(r.name)).map(r => r.name)).toEqual([]);
  }, 20_000);
  it('is remembered by whoever asked it', async () => {
    const lit = await Country.asked('dark-lamp'), before = Country.standing(lit);
    await lit.play('Go out and hold the ladder for Hob Ware');
    expect(Country.standing(lit)).toBeGreaterThan(before);
    const dark = await Country.asked('dark-lamp');
    await dark.play('Tell Hob Ware there is no time for the lamp');
    expect(Country.standing(dark)).toBe(before);
  }, 30_000);
});

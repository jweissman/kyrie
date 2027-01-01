import { describe, expect, it } from 'bun:test';
import { RegionFellows } from '../src/world/region-fellows';
import { KyrTemplates } from '../src/world/kyr-template';
import { ProcessAsks } from '../src/process/process-asks';
import { AimAsked } from '../src/presentation/aim-asked';
import { Promotion, type Candidate } from '../src/presentation/promotion';
import { QuestionMenu } from '../src/frame/question-menu';
import { Glanced } from './support/glanced';
import { TalkQuestion } from '../src/frame/talk-question';
import { Tiny } from './support/tiny';
import type { CreatureStore } from '../src/creature-store';

// A favour (OR-11135; DR-397): somebody who goes with the company asks something of it, wanted by a time, and what is
// answered, or left, comes back hours later. On a small country, an inn, its green, a moor and a mine, with two at the
// green who may be taken on.
class Country {
  static readonly hour = 'Wait an hour';
  // Those asked in a town, whose green is theirs.
  static readonly towns = ['dark-lamp', 'bad-tooth', 'unread-letter'];
  // The lines a generated country stages its favours by (data/generation/scenes/fellows.kyrt), as they are written.
  static readonly drawn = KyrTemplates.group(RegionFellows.template, 'favours', {}, 'fellows').join('\n');
  static start(stages: string, seed = 'a', packages: string[] = []): Promise<Tiny> {
    return Tiny.start(`Place inn "the inn" is room indoors. Place green "the green" is room outdoors.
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
  // The same, with a priestess at the inn who lets a pallet to a company that is weary, and the green to rest on.
  static async abed(brick: string): Promise<Tiny> {
    const t = await this.start(`${this.staged(brick)} Initially Set quantity(party, rations) to 4.
  Initially Assert weary(party). Initially Assert restful(green).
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
  // Hob Ware brought down, as by a blow.
  static fell(t: Tiny): Tiny {
    const { creatures } = t.campaign as unknown as { creatures: CreatureStore };
    const lease = creatures.acquire([t.campaign.readout.partyIds.find(id => id.includes('hob'))!]);
    try { lease.creatures[0]!.state.hp = 0; lease.commit(lease.creatures); } finally { lease.release(); }
    t.campaign.refreshProjection();
    return t.look();
  }
  static staged(brick: string): string {
    return `Stage favour "a favour" of ${brick} at ?here when travelsWith(?who, party)
    and at(party, ?here) and hasStopped(party) and mayAsk(?who) {
    asker bound to ?who.${this.towns.includes(brick) ? ' green bound to green.' : ''} }`;
  }
  // One favour alone, and Hob Ware an hour along when it is asked.
  static async asked(brick: string, seed = 'a'): Promise<Tiny> {
    const t = await this.start(this.staged(brick), seed);
    return t.play('Take Hob Ware on', this.hour, 'To the moor', this.hour);
  }
  static hours(n: number): string[] { return Array.from({ length: n }, () => this.hour); }
  // What can be said to Hob Ware, as his talk opens, but the leave.
  static said(t: Tiny): string[] {
    const focus = { kind: 'talk' as const, with: 't__hob', page: 0, trading: false };
    return TalkQuestion.of({ screen: t.screen, leaf: t.leaf }, focus, { campaign: t.campaign }).talk!.rows
      .filter(c => c.tone !== 'way' && c.command !== 'focus:place').map(c => c.label.split(' · ')[0]!);
  }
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
    expect(Country.led(t)[0]).toMatch(/^(Go out|Pay the smith|Read) .*(Hob Ware|Ansa Pell)/);
  }, 20_000);
  it('stands before the aim\'s own way on, which is gold and next, and under a danger here', async () => {
    const t = (await Country.asked('black-hand')).follow('seen'), asked = ["Hold Hob Ware's arm, and cut out the bite",
      'Tell Hob Ware to put the glove back'];
    // Turned to before the company goes on from here, once (HeardFirst, DR-651).
    expect(Country.led(t).slice(0, 3)).toEqual([asked[0]!, 'To the mine', asked[1]!]);
    expect(t.gold.map(a => a.label)).toEqual(['To the mine']);
    t.journey.put('wolves', 'moor');
    // A fight that should be won before the aim's way past it (DR-424).
    expect(Country.led(t.look())).toEqual(['Attack the wolves', 'To the mine', ...asked]);
  }, 20_000);
  // Hob had asked for his lamp as Thea was to be asked along (s0's warrior): the aim's own step too, and it leads.
});
describe('a favour asked, and its answers', () => {
  it('is ranked after every step an aim has to take, help to be asked among them, and before another aim', () => {
    const at = (w: keyof typeof Promotion.tiers) => Promotion.tiers[w][0] * 10 + Promotion.tiers[w][1];
    const steps = ['advance', 'bound', 'kin', 'help', 'about', 'named', 'toward'] as const;
    expect(steps.filter(w => at(w) >= at('favour'))).toEqual([]);
    expect(at('favour')).toBeLessThan(at('held'));
  });
  it('a debt paid is settled on the road; one left has a man with an adze behind it', async () => {
    const paid = await Country.asked('tin-bird');
    expect(paid.journey.latest).toContain('I sold him a tin bird');
    await paid.play("Add six coins to Hob Ware's four, and pay the man back", ...Country.hours(4));
    expect(paid.journey.latest).toContain('puts a tin bird on the ground between them');
    expect(paid.journey.measure('quantity', 'party', 'gold')).toBe(3);
    const left = await Country.asked('tin-bird');
    await left.play('Tell Hob Ware it is no debt of yours', ...Country.hours(4));
    expect(left.journey.latest).toContain("'You,' he says to Hob Ware.");
    expect(left.campaign.history.some(e => (e.combat?.length ?? 0) > 0)).toBe(true);
    // Beaten, he is routed (conflict.kyr): the scene had waited on his having yielded, which only a company does, and
    // he had never sat down (OR-12482).
    expect(left.journey.latest).toContain('The man with the adze sits down in the road');
  }, 30_000);
  // Beaten, he sat in the road with four coins before him, and no row spoke to him or gave him anything (OR-12600).
  it('one beaten for it is talked with, paid or helped up where he sits, and is gone once the company goes on', async () => {
    const sits = 'sits by the road with four coins', roof = 'Help the man with the adze up, and hold the other end of his roof';
    const faced = async () => {
      const t = await Country.asked('tin-bird');
      t.journey.roll('fail');
      const from = t.campaign.elapsed;
      await t.perform(t.journey.find('Walk back with Hob Ware and face the man with the adze')!.command);
      t.journey.roll();
      // An hour, as its row says, and then the fight; and he is beaten and yields in one line of it (OR-12601).
      expect(t.campaign.elapsed - from).toBe(7);
      const told = (t.leaf.exchange?.lines ?? []).map(l => l.text).join(' ');
      expect(told).toContain('The man with the adze is beaten, and yields.');
      expect(told).not.toMatch(/adze falls|They yield/);
      expect(Country.led(t).slice(0, 2)).toEqual(['Add six coins to the four', roof]);
      return t;
    };
    const paid = await faced();
    await paid.play('Ask about the house');
    expect(paid.journey.latest).toContain('My father built it');
    await paid.play('Ask Hob Ware about the man with the adze', 'Add six coins to the four');
    expect(paid.journey.latest).toContain('leaves a tin bird in the road');
    expect([paid.journey.measure('quantity', 'party', 'gold'), paid.journey.offers(roof)]).toEqual([3, false]);
    const helped = await faced();
    await helped.play(roof, ...Country.hours(3));
    expect(helped.journey.latest).toContain('the ridge-piece is on');
    const gone = await faced();
    await gone.play('To the green', 'To the moor');
    expect([gone.where('tfavour__man'), gone.journey.offers(roof), gone.journey.latest.includes(sits)])
      .toEqual([undefined, false, false]);
  }, 40_000);
  it('a lamp lit brings an old man in; one left dark costs the company whoever asked', async () => {
    // By night, whenever it was lit: held for him at four in the afternoon, he had come in by its light at once
    // (OR-12502).
    const lit = await Country.asked('dark-lamp');
    await lit.play('Go out and hold the ladder for Hob Ware', ...Country.hours(5));
    expect(lit.journey.latest).not.toContain('He came in by the lamp');
    await lit.play(...Country.hours(9));
    expect(lit.journey.latest).toContain('He came in by the lamp');
    expect(Country.along(lit)).toBe(true);
    const dark = await Country.asked('dark-lamp');
    await dark.play('Tell Hob Ware there is no time for the lamp', ...Country.hours(14));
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
    cands[2]!.marks = [{ kind: 'fight', said: 'Fail, and they fall on you first: you may well lose to them.', ask: true }];
    expect(led('rest', 120).acts.map(a => [a.choice, !!a.continues])).toEqual([['cut', false], ['leave', false]]);
    expect(led('rest', 120)).toMatchObject({ continuance: { kind: 'led', witness: 'cut' } });
  });
  // A bed was asked for in a talk, whose row said no time: at a shrine by night the one row was the priestess's, for
  // her pallet, and whoever had asked was dead in the morning (OR-12170: three led lives of the site's own four
  // worlds). Its row is the bed itself now, and says until when (OR-13283): the answers stand before it as they did.
  it('is led before a night\'s bed, and before a rest led where no aim leads', async () => {
    const answers = ["Hold Hob Ware's arm, and cut out the bite", 'Tell Hob Ware to put the glove back'];
    const led = (at: Tiny) => Country.led(at).filter(l => !/^Take (Ansa|up)/.test(l)).slice(0, 3);
    const t = await Country.abed('black-hand');
    await t.play('To the inn');
    expect(led(t)).toEqual([...answers, 'Take a pallet by the fire']);
    await t.play('To the green', 'Take Ansa Pell on', ...Country.hours(2));
    // (The mine's aim, held and not taken up, is the way to it: one row since the village's pages, DR-510.)
    expect(Country.led(Country.hurt(t)).slice(0, 2)).toEqual(answers);
    expect(Country.led(t)).toContain('Rest six hours');
    // And says whose asking it is that will not wait (OR-12507).
    expect(t.glance.continuance?.said).toBe('What Hob Ware asks of you will not wait that long.');
  }, 30_000);
  // A brick's place is its `home`, which is a word of the shared rules too (home(group, place)): bound to a place, it
  // had renamed theirs, and a second module at that place was refused, the life with it (OR-11164).
  // Asked as a company came in hurt where there was a bed, a letter wanted read in four hours had no hour on the page,
  // which led to the bed, and a carter had read it by morning.
  it('is wanted by its hour from the page it is asked on, before its story has written that it was asked', async () => {
    const t = await Country.asked('unread-letter'), c = t.campaign;
    const read = c.offered().find(a => /^Read .* the letter as it stands/.test(a.name))!;
    expect(t.journey.holds('askedFavour', 'hob')).toBe(false);
    expect(ProcessAsks.stands(c, read)).toEqual({ here: true, by: 't__hob', left: 240 });
  });
  it('leaves the shared rules their words, whatever its sockets are called', async () => {
    const t = await Country.asked('tin-bird'), { relations, entities } = t.campaign.world.module;
    const named = new Set(entities.map(e => e.id));
    expect(relations.some(r => r.name === 'home')).toBe(true);
    expect(relations.filter(r => named.has(r.name)).map(r => r.name)).toEqual([]);
  }, 20_000);
  // The six of 27 December (OR-12456): each asks, is answered or let be, and comes back.
  const comes: [brick: string, asks: string, answer: string, hours: number, back: string][] = [
    ['warm-egg', 'an egg the size of a loaf', 'Have Hob Ware set the egg down for its mother', 5, 'folds the blanket very small'],
    ['warm-egg', 'I would like to keep it', 'Let Hob Ware keep the egg', 4, 'A claw clicks on stone behind you'],
    ['warm-egg', 'I would like to keep it', 'Let Hob Ware keep the egg', 6, 'and eats buttons'],
    ['white-horse', 'A white horse will be the end of me', 'Walk in front of Hob Ware, to meet the white horse', 6, 'nine coins and an apple'],
    ['white-horse', 'It is today', 'Tell Hob Ware the fortune was a waste of a penny', 6, 'goes into the ditch'],
    ['left-wedding', 'That is my wedding', 'Hurry Hob Ware away from the wedding', 4, 'They put a pair of good shoes down'],
    ['bad-tooth', 'It is a tooth', "Pay the smith, and hold Hob Ware's hand", 7, 'eats a whole onion'],
    ['bad-tooth', 'It is a tooth', 'Tell Hob Ware the tooth will settle', 7, 'the size of a turnip'],
    ['unread-letter', 'I never learned to read', 'Read Hob Ware the letter as it stands', 5, 'Not when he sank the last one']];
  it('is one of three for each ground, and which is the country\'s to draw', async () => {
    const { complication } = await Bun.file('data/situations/bricks.json').json() as { complication: { groups:
      Record<string, (string | { brick: string; on?: string[] })[]> } };
    const rows = Object.values(complication.groups).flat().filter(r => typeof r !== 'string');
    for (const on of ['town', 'road', 'indoors']) {
      expect(new Set(rows.filter(r => r.on?.includes(on)).map(r => r.brick)).size).toBeGreaterThanOrEqual(3);
    }
    const asked = new Set<string>();
    for (const seed of ['a', 'b', 'c', 'd', 'e', 'f']) {
      const t = await Country.start(Country.drawn, seed);
      await t.play('Take Hob Ware on', 'To the moor', Country.hour);
      asked.add(t.journey.latest.split('\n').at(-1)!);
    }
    expect(asked.size).toBeGreaterThan(1);
  }, 30_000);
  for (const [brick, asks, answer, hours, back] of comes) {
    it(`${brick}, answered "${answer}", comes back: ${back}`, async () => {
      const t = await Country.asked(brick);
      expect(t.journey.latest).toContain(asks);
      await t.play(answer, ...Country.hours(hours));
      expect(t.journey.latest).toContain(back);
    }, 30_000);
  }
  // Each has one question to it while it is not yet answered (OR-12410: the man with the adze an hour behind, and none
  // of Tolman's topics about him), once.
  // The mage and the thief answered Thea in the last hour she wanted it by, and were told what lay behind the stone and
  // what she had come to think of it in one breath, twelve clauses (OR-12584).
  it('done in the last hour it was wanted by, comes back later and not in the same breath', async () => {
    const t = await Country.asked('hares-in-the-wall'), over = 'Go over the wall with Hob Ware';
    await t.play(...Country.hours(4), ...Array.from({ length: 3 }, () => 'Wait a while'), over);
    expect(t.journey.latest).toMatch(/eleven coins in a child's shoe|a third with no ears/);
    expect(t.journey.latest).not.toContain('He never could count');
    await t.play(...Country.hours(3));
    expect(t.journey.latest).toContain('He never could count');
  }, 20_000);
});
describe('where and by whom a favour is answered', () => {
  // Its two answers had been rows of every page for the five hours a favour waits, 66 pages and 68 of the 164 of four
  // first hours, among the company's own and with no word of who waited on them (the census of the page's verbs, 28
  // December; OR-12933). What is said to somebody and is too long for a row is said in talk with them (QuestionTitle).
  it('is answered, once they have gone on from there, in talk with whoever asked, whose row says so', async () => {
    const t = await Country.asked('black-hand'), answers = ["Hold Hob Ware's arm, and cut out the bite", 'Tell Hob Ware to put the glove back'];
    const rows = () => QuestionMenu.drawn(Glanced.of(t.session).frame(), 'here', []).choices.map(c => [c.label.split(' · ')[0]!, c.note]);
    const talk = () => rows().filter(([l]) => l === 'Talk to Hob Ware');
    expect([rows().filter(([l]) => answers.includes(l!)).length, talk()]).toEqual([2, [['Talk to Hob Ware', undefined]]]);
    await t.play('To the green');
    expect([rows().filter(([l]) => answers.includes(l!)).length, talk()]).toEqual([0, [['Talk to Hob Ware', 'waits for your answer']]]);
    expect(Country.said(t)).toEqual([...answers, 'Ask about the bite']);
    // Answered, he has nothing more to be asked, and no row (DR-526).
    await t.play('Tell Hob Ware to put the glove back');
    expect(talk()).toEqual([]);
  }, 20_000);
  it('can be asked about before it is answered, once', async () => {
    const about: Record<string, string> = { 'tin-bird': 'the tin bird', 'dark-lamp': 'his uncle', 'black-hand': 'the bite',
      'warm-egg': 'the nest', 'hares-in-the-wall': 'his father', 'white-horse': 'the woman at the fair',
      'left-wedding': 'who is waiting', 'bad-tooth': 'the smith', 'unread-letter': 'the letter' };
    for (const [brick, of] of Object.entries(about)) {
      const t = await Country.asked(brick), ask = `Ask Hob Ware about ${of}`;
      await t.play(ask);
      expect([brick, t.journey.latest]).toEqual([brick, expect.stringMatching(/Hob Ware/)]);
      expect([brick, t.journey.offers(ask)]).toEqual([brick, false]);
    }
  }, 60_000);
  it('is remembered by whoever asked it', async () => {
    const lit = await Country.asked('dark-lamp'), before = Country.standing(lit);
    await lit.play('Go out and hold the ladder for Hob Ware');
    expect(Country.standing(lit)).toBeGreaterThan(before);
    const dark = await Country.asked('dark-lamp');
    await dark.play('Tell Hob Ware there is no time for the lamp');
    expect(Country.standing(dark)).toBe(before);
  }, 30_000);
  // A wall was gone over from a shrine a mile off, and its hare found there (OR-12501).
  it('is answered at the wall it is of, and from anywhere else by letting whoever asked go back', async () => {
    const t = await Country.asked('hares-in-the-wall'), offers = (l: string) => t.journey.offers(l);
    const over = 'Go over the wall with Hob Ware';
    const back = 'Give Hob Ware two hours to go back to the wall', keep = 'Tell Hob Ware the wall will keep';
    expect([over, back, keep].map(offers)).toEqual([true, false, true]);
    await t.play('To the mine');
    // Neither in front of whoever would fall on them: in the robbers' camp they had been the page's eleventh and
    // twelfth verb (OR-12586). And with nobody there, both said to him in talk (OR-12933).
    expect([over, back, keep].map(offers)).toEqual([false, false, false]);
    t.journey.put('wolves', 'green');
    t.look();
    expect([over, back, keep].map(offers)).toEqual([false, true, true]);
    const page = QuestionMenu.drawn(Glanced.of(t.session).frame(), 'here', []).choices.map(c => c.label);
    expect([back, keep].map(l => page.includes(l))).toEqual([false, false]);
    // His talk leaves out his name where it is only the one spoken to.
    expect(Country.said(t)).toEqual(['Give two hours to go back to the wall', keep, 'Ask about his father']);
    // Answered at the last of its hours, what comes of it comes after a while, not in the same breath.
    await t.play(...Country.hours(3), back);
    expect(t.journey.latest).toContain("comes back with a child's shoe");
    expect(t.journey.latest).not.toContain('out of nothing');
    await t.play(...Country.hours(3));
    expect(t.journey.latest).toContain('out of nothing');
    const tooth = await Country.asked('bad-tooth');
    await tooth.play('To the mine');
    const smith = tooth.journey.offers("Pay the smith, and hold Hob Ware's hand");
    expect([smith, tooth.journey.offers("Draw Hob Ware's tooth yourself")]).toEqual([false, true]);
  }, 20_000);
  // "Hilary Ellery has had a carter read the letter, out loud, in the road" came four rooms down a dungeon (OR-12985).
  it('comes back on the road where it is of the road, and not under a roof', async () => {
    const t = await Country.start(`${Country.staged('unread-letter')} Place cave "the cave" is room underground.
  Passage crack "the crack" is path between moor and cave taking 10 minutes.`);
    const carter = 'a carter read the letter, out loud, in the road';
    await t.play('Take Hob Ware on', Country.hour, 'To the moor', Country.hour, 'To the cave', ...Country.hours(5));
    expect(t.journey.latest).not.toContain(carter);
    await t.play('To the moor');
    expect(t.journey.latest).toContain(carter);
  }, 20_000);
  // Giles Hale, told that it would keep, came on, and five hours later put everything down and went (OR-13902).
  it('takes whoever asked it away where it is let be, and never where it was answered', async () => {
    const goes = 'going back to look at that wall', t = await Country.asked('hares-in-the-wall');
    await t.play('Tell Hob Ware the wall will keep', ...Country.hours(6));
    expect([Country.along(t), t.journey.latest.includes(goes)]).toEqual([true, false]);
    const left = await Country.asked('hares-in-the-wall');
    await left.play(...Country.hours(6));
    expect([Country.along(left), left.journey.latest.includes(goes)]).toEqual([false, true]);
  }, 20_000);
  it('is not answered by, nor comes back on, whoever lies senseless, until they wake', async () => {
    const t = await Country.asked('hares-in-the-wall'), keep = 'Tell Hob Ware the wall will keep';
    Country.fell(t);
    expect(t.journey.offers(keep)).toBe(false);
    await t.play(...Country.hours(6));
    expect(t.journey.latest).not.toContain('going back to look at that wall');
  }, 20_000);
});

// Told that a night under a roof came first, s4's warrior was led to two hours in the deep workings while Diggory went
// back to a wall, and what goes about there killed them both (OR-13413).
describe('what is asked, below, where something goes about', () => {
  it('leads no answer that would keep the company where something may find it before a step that would not', () => {
    const cand = (choice: string, minutes: number, ...marks: Candidate['marks'][number]['kind'][]) => ({ choice,
      command: choice, label: choice, kind: 'act', whys: [], order: 0, minutes,
      marks: marks.map(kind => ({ kind, said: kind })) }) as unknown as Candidate;
    const asks = new Map(['stay', 'leave'].map(c => [c, { here: false, left: 10, by: 'Diggory' }]));
    const led = (...cands: Candidate[]) => AimAsked.before(asks, cands, {
      acts: [{ ...Promotion.gild(cands[0]!), continues: true as const }],
      continuance: { kind: 'gilded', witness: cands[0]!.choice, need: true, said: 'A night under a roof first.' } });
    const rows = (l: ReturnType<typeof led>) => l.acts.map(a => [a.choice, !!a.continues]);
    const home = led(cand('home', 49), cand('stay', 120, 'roused'), cand('leave', 0));
    expect(rows(home)).toEqual([['home', true], ['stay', false], ['leave', false]]);
    expect(home.continuance).toMatchObject({ witness: 'home',
      said: 'A night under a roof first. What Diggory asks of you will not wait that long.' });
    // Where nothing goes about, or the step itself stays longer among it, the answers lead as they did.
    expect(rows(led(cand('home', 49), cand('stay', 120), cand('leave', 0)))[0]).toEqual(['stay', true]);
    expect(rows(led(cand('rest', 360, 'roused'), cand('stay', 120, 'roused'), cand('leave', 0)))[0])
      .toEqual(['stay', true]);
  });
});
describe('a favour wanted by a night', () => {
  // The ladder was offered at ten to eight the next morning, for an uncle due over the hill the night before, and
  // nothing more was heard of him (OR-13626).
  it('is not asked once the night has gone, and word comes by day to whoever slept indoors', async () => {
    const t = await Country.asked('dark-lamp'), ladder = 'Go out and hold the ladder for Hob Ware';
    await t.play('To the green', 'To the inn');
    expect(t.journey.offers(ladder)).toBe(true);
    await t.play(...Country.hours(24));
    expect(t.journey.latest).not.toContain('goes home to bury him');
    expect(t.journey.offers(ladder)).toBe(false);
    await t.play('To the green');
    expect(t.journey.latest).toContain('goes home to bury him');
  }, 30_000);
});

import { describe, expect, it } from 'bun:test';
import { Tiny } from './support/tiny';
import { HonestPlayer } from './support/honest-player';
import { PlayerFrame } from '../src/presentation/player-frame';
import { Processes } from '../src/process';

// Where a small story may end one way or another (OR-11112), each on somebody by some water in a tiny world, played to
// where it forks: the page leads to every way it may end, and marks none as the one to take.
class Fork {
  static readonly kept = 'keeper bound to fisher.';
  // By story: who is in it, what is done to come to the fork, and the ends to be had there, by their words.
  static readonly of: Record<string, { roles: string; played: string[]; ends: string[] }> = {
    'false-tokens': { roles: this.kept, played: ['Talk to Abel', 'Ask Abel what the market', 'Take your leave'],
      ends: ['Rake ash over the tokens', 'that Abel casts them'] },
    'peat-man': { roles: this.kept, played: ['Talk to Abel', 'Ask Abel about the lamp', 'Lift the sack',
      'Take your leave'], ends: ['Tell Abel this man died long before', 'Tell Abel it is their father',
      'Lay the sack back'] },
    'toll-dish': { roles: this.kept, played: ['Talk to Abel', 'Ask Abel why the yard is empty',
      'Look over the toll-dish', 'Take your leave'], ends: ['Show Abel the second rim', 'Tell Abel the dish is fair'] },
    'pound-heifer': { roles: this.kept, played: ['Talk to the girl', 'Ask the girl about the heifer',
      'Take your leave'], ends: ['Pay the heifer\'s fine', 'Ask Abel to forgive the fine'] },
    'crossed-lines': { roles: 'keeper bound to fisher. water bound to shore.', played: ['Talk to Abel',
      'Ask Abel about the fishing', 'To the lakeside',
      'Talk to the woman in the other boat', 'Ask the woman in the other boat about the lines', 'Take your leave'],
    ends: ['Drive a stake at the alder\'s stump', 'Cut the other boat\'s lines'] } };
  static async at(story: string, played: readonly string[] = this.of[story]!.played): Promise<Tiny> {
    const { roles } = this.of[story]!;
    const t = await Tiny.start(`Place shore "the lakeside" is room outdoors.
  Place hut "the hut" is room outdoors.
  Passage shore_way "the shore path" is path between shore and hut taking 5 minutes.
  Person fisher "Abel" at hut { Role "a fisher". Peaceable. }
  Stage story "a small story" of ${story} at hut { ${roles} }
  Company party "You" of 1 at hut.
  Initially Set quantity(party, gold) to 5.`, { horizon: ['belongings'], seed: 'picayune' });
    for (const act of played) { await t.play(act); }
    return t;
  }
  // The rows the page has for the ends: those it leads with, and the talks it leads to that hold them.
  static led(t: Tiny, story: string) {
    const rows = PlayerFrame.of(t.campaign).rows;
    return this.of[story]!.ends.map(e => {
      const row = rows.find(r => r.choice.name.includes(e)), who = row?.action.speaker;
      return t.glance.acts.find(a => a.label.includes(e) || (!!who && a.subject === who));
    });
  }
}

describe('a story that may end one way or another', () => {
  it.each([["false-tokens"], ["peat-man"], ["toll-dish"], ["pound-heifer"], ["crossed-lines"]] as const)(
    'has every end led to, and none in gold nor what a talk is led to for: %s', async story => {
      const t = await Fork.at(story), led = Fork.led(t, story);
      expect(led.map(a => !!a)).toEqual(led.map(() => true));
      expect(t.gold.length).toBe(0);
      expect(led.flatMap(a => [a?.for, ...(a?.inside ?? []).map(i => i.command)]).filter(x => !!x)).toEqual([]);
    });
  it('says so where its aim is followed and nothing here is its one step', async () => {
    const t = await Fork.at('crossed-lines');
    expect(t.screen.aims?.find(a => a.followed)?.text).toContain('Settle the two boats');
    expect(t.glance.continuance?.said).toBe('This is where your aim is. How it ends is yours to choose.');
  });
  // An end of its story to be had here, and the aim's own place elsewhere, down the shore: the aim is not here, and its
  // way is led (OR-11751; a village's resignation offered in its barn, while its miller was to be asked at her mill).
  it('is led on to its place from wherever only an end of its story is to be had', async () => {
    const t = await Tiny.start(`Place shore "the shore" is room outdoors. Place hut "the hut" is room outdoors.
      Place lane "the lane" is room outdoors. Passage hut_way "the lane" is path between hut and lane taking 5 minutes.
      Passage shore_way "the shore path" is path between lane and shore taking 5 minutes.
      Initially Assert been(party, lane).
      Person ann "Ann" at hut { Role "a keeper". Peaceable. }
      Person bet "Bet" at shore { Role "a fisher". Peaceable. }
      Relation ledKept(group). Relation ledSold(group). Discovery tide "The tide turns at six.".
      Situation boat "The boat" at hut {
        Core sale "what is to be done with the boat" of ann resolved when ledKept(party) or ledSold(party).
        Turn "the tide is known" when knows(party, tide).
        Done when ledKept(party) or ledSold(party).
      }
      Action sell(actor: group, site: place) "Have Ann sell the boat" at hut { Speaker ann. Requires company(actor). Time 1.
        On success { Assert ledSold(actor). } Result "Sold.". }
      Action keep(actor: group, site: place) "Have Ann keep the boat" at hut { Speaker ann. Requires company(actor) and knows(actor, tide).
        Time 1. On success { Assert ledKept(actor). } Result "Kept.". }
      Topic when_turns with bet "Ask Bet when the tide turns" when at(bet, shore) once { Says "'At six.'". On discuss { Assert knows(actor, tide). } }
      Objective ask_bet when not knows(party, tide) toward shore "Ask at the shore when the tide turns.".
      Company party "You" of 1 at hut.`, { horizon: ['belongings'] });
    t.follow('ask_bet');
    expect(t.glance.continuance?.said).not.toBe('This is where your aim is. How it ends is yours to choose.');
    expect(t.gold.map(a => a.label)).toEqual(['To the lane']);
  });
  // Two who would each do something else with one thing, in two houses: whichever the company stands before, each is
  // led to and neither is gold, on the page or on the map (OR-13863).
  it('is led to whoever each end is to be had with, from beside either and from between them', async () => {
    const t = await Tiny.start(`Place lane "the lane" is room outdoors.
      Place mill "the mill" is room outdoors. Passage mill_way "the mill path" is path between lane and mill taking 5 minutes.
      Place forge "the forge" is room outdoors. Passage forge_way "the forge path" is path between lane and forge taking 5 minutes.
      Person ann "Ann" at mill { Role "a miller". Peaceable. } Person bet "Bet" at forge { Role "a smith". Peaceable. }
      Relation bellKept(group). Relation bellSunk(group).
      Situation bell "The bell" at lane {
        Core use "what is to be done with the bell" of ann resolved when bellKept(party) or bellSunk(party).
        Turn "it is up" when been(party, lane).
        Done when bellKept(party) or bellSunk(party).
      }
      Topic give_ann with ann "Give Ann the bell" when true once { Says "'I will hang it.'". On discuss { Assert bellKept(party). } }
      Topic give_bet with bet "Give Bet the bell" when true once { Says "'I will sink it.'". On discuss { Assert bellSunk(party). } }
      Objective settle when not bellKept(party) and not bellSunk(party) until bellKept(party) or bellSunk(party) toward ann, bet "Give up the bell.".
      Company party "You" of 1 at lane.`, { horizon: ['belongings'] });
    await t.play('To the mill', 'To the lane', 'To the forge', 'To the lane');
    t.follow('settle');
    const led = () => t.glance.acts.filter(a => a.why === 'ends').map(a => a.label).sort();
    expect([led(), t.gold.length, t.glance.following]).toEqual([['To the forge', 'To the mill'], 0, undefined]);
    expect(t.glance.continuance?.said).toBe('How it ends is yours to choose.');
    await t.play('To the mill');
    expect([t.glance.acts.slice(0, 2).map(a => a.label).sort(), t.gold.length, t.glance.following])
      .toEqual([['Talk to Ann', 'To the lane'], 0, undefined]);
    expect(t.glance.continuance?.said).toBe('This is where your aim is. How it ends is yours to choose.');
  });
  // Asked after a dead boy, the company had the truth to say, a kindness and nothing, and the truth stood in gold.
  it('has its question led to in gold, and none of several answers that would each meet the aim', async () => {
    const t = await Tiny.start(`Place hut "the hut" is room outdoors. Person ann "Ann" at hut { Role "a keeper". Peaceable. }
      Relation toldHer(group). Relation truly(group).
      Topic asks with ann "Hear Ann out" when true once { Says "'Did he say anything?'". }
      Topic says_truly with ann "Say that he did not" answering asks when true { Says "'No.'". On discuss { Assert toldHer(party). Assert truly(party). } }
      Topic says_kindly with ann "Say that he spoke of her" answering asks when true { Says "'Yes.'". On discuss { Assert toldHer(party). } }
      Objective tell when not toldHer(party) until toldHer(party) toward ann "Answer Ann.".
      Company party "You" of 1 at hut.`, { horizon: ['belongings'] });
    t.follow('tell');
    await t.play('Hear Ann out');
    expect(t.gold.map(a => [a.label, a.for, (a.inside ?? []).filter(i => i.aspects.includes('undertaking'))]))
      .toEqual([['Talk to Ann', undefined, []]]);
  });
  // A life that kept to the page had shown the market's man the scarf before it knew what he was there for.
  it('leads to whoever may yet tell of it before any end', async () => {
    const t = await Fork.at('false-tokens', []);
    expect(t.glance.acts.slice(0, 2).map(a => [a.why, a.label])).toEqual([['asked', 'Talk to Abel'],
      ['ends', 'Talk to the market\'s man']]);
  });
  // A whole life that had left the turf-cutter and taken up what it owed him was led out of his door again, to and fro.
  it('leads its ends before any way on, come back to for the aim it left', async () => {
    const t = await Fork.at('peat-man');
    await t.play('To the lakeside');
    const left = t.screen.aims!.find(a => a.text.includes('who lies in the peat'))!;
    await t.session.command({ key: `follow:${left.id}` });
    await t.play('To the hut');
    expect(t.glance.acts.slice(0, 2).map(a => a.why)).toEqual(['ends', 'ends']);
    expect(t.glance.continuance?.said).toBe('This is where your aim is. How it ends is yours to choose.');
  });
  it.each([["peat-man"], ["toll-dish"], ["crossed-lines"]] as const)(
    'comes to different ends for two who keep to the page and take a different row of those it leads with: %s',
    async story => {
      const came = new Set<string>();
      for (const nth of [0, 1]) {
        const t = await Fork.at(story), life = new HonestPlayer(t.session, undefined, nth);
        const forked = () => PlayerFrame.of(t.campaign).rows.some(r => Processes.ending(t.campaign, r.action));
        for (let i = 0; i < 3 && forked(); i++) { await life.step(); }
        expect(forked()).toBe(false);
        came.add(life.log.at(-1)!);
      }
      expect(came.size).toBe(2);
    });
});

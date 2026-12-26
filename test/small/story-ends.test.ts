import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { HonestPlayer } from '../support/honest-player';
import { PlayerFrame } from '../../src/presentation/player-frame';
import { Processes } from '../../src/process';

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
      'Ask Abel about the fishing', 'To the lakeside', 'Resolve to settle the two boats',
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
    for (const act of played) {
      const led = act.startsWith('Resolve') && t.glance.acts.find(a => a.label.startsWith(act));
      if (led) { await t.session.command({ key: led.command! }); } else { await t.play(act); }
    }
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
    await t.session.command({ key: t.glance.acts.find(a => a.label.startsWith('Resolve'))!.command! });
    t.look();
    expect(t.glance.continuance?.said).not.toBe('This is where your aim is. How it ends is yours to choose.');
    expect(t.gold.map(a => a.label)).toEqual(['To the lane']);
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

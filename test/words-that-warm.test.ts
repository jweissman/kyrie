import { describe, expect, it } from 'bun:test';
import { Tiny } from './support/tiny';
import { TalkFocus } from '../src/presentation/talk-focus';
import type { Choice } from '../src/presentation/choice-list';
import { QuestionAsked } from '../src/frame/question-asked';
import type { Frame } from '../src/creation/protocol';

// Words that warm (the owner, 28 December: "several conversation-carried actions that are available to everyone
// (inspire, praise/compliment/etc...) and give minor relational bonuses; for most people these are unlikely to have
// much effect but if you have high charisma or other perks they may be heuristically favored more often"; DR-522,
// OR-13308). Praise, a jest and a heartening word, said by any company to anybody it is talking with, one a day to
// each. Each is a check, heard by a part of the hearer: their demeanor, their wit, their faith, and their nature.
// A yard on the kernel and the bonds: a carter nobody has graded, a quick goose-girl who makes things, and a stiff
// reeve who keeps them. No word is said to one who is no friend, or by a company under threat.
const yard = `
  Place yard "the yard" is room outdoors.
  Company party "You" of 1 at yard.
  Person wat "Wat" at yard { Role "a carter". Ancestry human. Peaceable. Pronouns he. }
  Person nan "Nan" at yard { Role "a goose-girl". Ancestry human. Peaceable. Pronouns she. }
  Person odo "Odo" at yard { Role "the reeve". Ancestry human. Peaceable. Pronouns he. }
  Initially Set grade(nan, feature_wit) to 5. Initially Assert natureOf(nan, nature_artisan).
  Initially Set grade(odo, feature_demeanor) to 1. Initially Set grade(odo, feature_faith) to 4.
  Initially Assert natureOf(odo, nature_guardian).
  Topic wat_mill with wat "Ask Wat about the mill" when true once { Says "'Burned in the spring,' says Wat.". }
  Goal false.`;
const words = ['praise', 'jest', 'hearten'];
class Yard {
  static start(more = ''): Promise<Tiny> { return Tiny.start(`${yard}${more}`, { horizon: ['bonds'] }); }
  static said(t: Tiny): string[] {
    return t.campaign.offered().filter(o => words.includes(o.schema ?? '')).map(o => o.name);
  }
  static n(t: Tiny, name: string, ...args: string[]): number {
    return t.world.number({ kind: 'call', name, args } as never);
  }
  // What each word is to beat with whoever is addressed: praise, a jest, heart.
  static toBeat(t: Tiny): number[] { return ['dc_praise', 'dc_jest', 'dc_hearten'].map(d => this.n(t, 'toBeat', d)); }
  static standing(t: Tiny, who: string): number { return this.n(t, 'standingWith', `t__${who}`, 'party'); }
  // The rows of the talk's page, as the engine asks them.
  static rows(t: Tiny): string[] {
    const asked = QuestionAsked.settle(t.session, { screen: t.screen, leaf: t.leaf } as Frame);
    return asked.talk?.rows.map(r => r.label) ?? [];
  }
}
describe('words that warm', () => {
  it('are said in a talk alone, to anybody, and are no reason for one', async () => {
    const t = await Yard.start();
    expect(Yard.said(t)).toEqual([]);
    await t.play('Talk to Wat');
    expect(Yard.said(t)).toEqual(['Praise Wat\'s work', 'Share a jest with Wat', 'Hearten Wat with a word']);
    // Asked his one question and left, Wat has no row for a word that might still be said to him (DR-526).
    await t.play('Ask Wat about the mill', 'Take your leave');
    expect(t.campaign.offered().some(o => /^talk_to\(party,t__wat/.test(o.id))).toBe(true);
    expect(t.glance.acts.map(a => a.label)).not.toContain('Talk to Wat');
  });
  // The gold-follower, led to a man under a fall, had praised him and never made the promise the talk was led for
  // (test/iscoed-opening, 28 December): a word by the way never stands for an open talk.
  it('never stand for an open talk, while a thing is still to be asked', async () => {
    const t = await Yard.start(`
      Entity mill_lit: fact "Nobody knows who lit the mill.".
      Topic nan_mill with nan "Ask Nan who lit the mill" when true once {
        Says "'Nobody knows,' says Nan.".
        On discuss { Assert knows(actor, mill_lit). }
      }`);
    await t.play('Talk to Nan');
    expect(Yard.said(t)).toHaveLength(3);
    const people = t.glance.lenses?.people, theirs = [...people?.promoted ?? [], ...people?.rest ?? []];
    expect(theirs.find(a => a.choice === 't__nan#talk')?.command).toBe('t__nan_mill');
  });
  it('are heard by a part of the hearer: demeanor, wit and faith, and their nature', async () => {
    const t = await Yard.start();
    await t.play('Talk to Wat');
    expect(Yard.toBeat(t)).toEqual([16, 16, 16]);
    // Quick, and one who makes things: a jest is four easier, praise two.
    await t.play('Take your leave', 'Talk to Nan');
    expect(Yard.toBeat(t)).toEqual([14, 12, 16]);
    // Stiff, and one who keeps things: praise two harder for his demeanor and two easier for his nature; heart easier.
    await t.play('Take your leave', 'Talk to Odo');
    expect(Yard.toBeat(t)).toEqual([16, 16, 15]);
  });
  // The gaoler at the grate of the mill speaks first, by a rule of his own after the words are weighed: heartened at
  // once, there had been no saying how hard it was, and the act threw (the night of 29 December).
  it('wait until they are weighed for whoever speaks to the company first', async () => {
    const t = await Yard.start(`
      Relation whistled(place).
      Action whistle(actor: group, site: place) "Whistle" {
        Time 1 minute. Requires able(actor) and company(actor) and at(actor, site).
        On success { Assert whistled(site). } Result "You whistle.".
      }
      Rule odo_asks when whistled(yard) and not addressed(odo, party) says "'What do you want?' says Odo." {
        Assert addressed(odo, party).
      }
      Topic odo_want with odo "Say you are passing through" when true once { Says "'Then pass,' says Odo.". }
      Topic odo_road with odo "Ask Odo about the road" when true once { Says "'It goes on,' says Odo.". }`);
    await t.play('Whistle');
    expect(t.world.related('addressed').map(r => r.args[0])).toEqual(['t__odo']);
    expect(Yard.said(t).filter(() => Yard.toBeat(t).includes(0))).toEqual([]);
    await t.play('Say you are passing through');
    expect([Yard.said(t).length, Yard.toBeat(t)]).toEqual([3, [16, 16, 15]]);
  });
  it('are one standing when they land, told as the hearer takes it, and one a day to each', async () => {
    const t = await Yard.start();
    await t.play('Talk to Nan');
    t.journey.roll('pass');
    await t.play('Share a jest with Nan');
    expect(t.journey.latest).toContain('Nan laughs, and gives you one back.');
    expect([Yard.standing(t, 'nan'), Yard.said(t)]).toEqual([1, []]);
    // Another day, another word; and somebody else may be given one today.
    await t.play('Take your leave', 'Talk to Odo');
    expect(Yard.said(t)).toHaveLength(3);
    await t.play('Praise Odo\'s work');
    expect(t.journey.latest).toContain('\'Somebody has to,\' says Odo, and is pleased.');
    await t.play('Take your leave', ...Array.from({ length: 24 }, () => 'Wait an hour'), 'Talk to Nan');
    expect(Yard.said(t)).toHaveLength(3);
  });
  it('change nothing when they miss, but that the day\'s word is said', async () => {
    const t = await Yard.start();
    await t.play('Talk to Wat');
    t.journey.roll('fail');
    await t.play('Hearten Wat with a word');
    expect(t.journey.latest).toContain('\'So they say,\' says Wat.');
    expect([Yard.standing(t, 'wat'), Yard.said(t)]).toEqual([0, []]);
  });
  it('warm nobody past warm: after that it is deeds', async () => {
    const t = await Yard.start(' Initially Set standingWith(wat, party) to 3.');
    await t.play('Talk to Wat');
    expect(Yard.said(t)).toEqual([]);
  });
  it('are said with an edge by a company with one of presence, of wit or of warmth', async () => {
    const t = await Yard.start();
    await t.play('Talk to Wat');
    const member = t.world.related('memberOf').map(r => r.args[0]!)[0]!;
    const edged = (word: string) => Number(Yard.n(t, 'persona', member, `persona_${word}`) >= 4);
    expect(['dc_praise', 'dc_jest', 'dc_hearten'].map(d => Yard.n(t, 'edge', d)))
      .toEqual([edged('presence'), edged('wit'), edged('warmth')]);
  });
});
// One word stands in a talk at most, the likeliest to land. It never takes the place of a thing to ask, never makes
// a page fold (DR-267's four), and lengthens a fold only where it is likely: a carter's talk had lost its third
// question behind "Something else…" to three words nobody was likely to land, a wagoner's leave had grown a second
// page for them, and a boy's talk of two pages was four.
describe('a word by the way, among the rest of a talk', () => {
  const row = (label: string, does: string, looks?: string): Choice =>
    ({ id: label, label, tone: 'person', does, ...looks ? { looks } : {} }) as Choice;
  const asks = ['mill', 'ford', 'weir'].map(w => row(`Ask about the ${w}`, `wat_${w}`));
  const jest = row('Jest', 'jest', 'likely'), praise = row('Praise', 'praise', 'unlikely');
  const hearten = row('Hearten', 'hearten', 'an even chance');
  const labels = (order: (Choice | 'trade')[]) => order.map(c => c === 'trade' ? c : c.label);
  it('waits while there is something to ask, holds no talk open, and is a page on for one who turns back', async () => {
    const t = await Yard.start();
    await t.play('Talk to Wat');
    expect(Yard.rows(t)).toEqual(['Ask about the mill']);
    // The last thing asked, the talk is over (OR-13285): a word left to say is nothing it goes on for.
    await t.play('Ask Wat about the mill');
    expect(Yard.rows(t)).toEqual(['Leave it there…', 'Ask again…']);
    expect(t.journey.holds('addressed', 'wat', 'party')).toBe(false);
    await t.play('Talk to Wat');
    expect(Yard.rows(t)).toEqual(['Leave it there…', 'Something else…']);
    await t.perform('focus:page:1');
    expect(Yard.rows(t).slice(0, 2)).toEqual(['Share a jest with Wat · an even chance', 'Ask again about the mill']);
  });
  it('stands on the first page, after what is asked, where it is likely to land', async () => {
    const t = await Yard.start(' Topic nan_geese with nan "Ask Nan about the geese" when true once { Says "\'Mine.\'". }');
    await t.play('Talk to Nan');
    expect(Yard.rows(t)).toEqual(['Ask about the geese', 'Share a jest with Nan · likely']);
    await t.play('Ask Nan about the geese');
    expect(Yard.rows(t)).toEqual(['Leave it there…', 'Ask again…']);
  });
  it('stands by itself, and makes no fold, where there is nothing to ask and nothing asked', async () => {
    const t = await Yard.start();
    await t.play('Talk to Wat', 'Take your leave', 'Talk to Odo');
    // (And nothing of anybody else's: Wat is talked to on the place's page, a press away. DR-591.)
    expect(Yard.rows(t).filter(r => /^(Praise|Share a jest|Hearten) /.test(r))).toHaveLength(1);
    expect(Yard.rows(t)[0]).toMatch(/^(Praise|Share a jest|Hearten) /);
    expect(Yard.rows(t).filter(r => r.startsWith('Talk to '))).toEqual([]);
    expect(Yard.rows(t).some(r => /Something else/.test(r))).toBe(false);
  });
  it('is one alone: it gives way to a full page of questions, and is in a fold already there only where it is likely', () => {
    expect(labels(TalkFocus.unforced([...asks, jest, praise], 3, []))).toEqual(asks.map(c => c.label));
    expect(labels(TalkFocus.unforced([...asks.slice(0, 2), praise, jest], 3, [])))
      .toEqual([...asks.slice(0, 2).map(c => c.label), 'Jest']);
    expect(labels(TalkFocus.unforced([...asks.slice(0, 2), praise, hearten], 3, []))).toEqual(labels(asks.slice(0, 2)));
    const long = [...asks, row('Ask about the lock', 'wat_lock')];
    expect(labels(TalkFocus.unforced([...long, praise, jest], 3, []))).toEqual([...labels(long), 'Jest']);
    expect(labels(TalkFocus.unforced([...long, praise, hearten], 3, []))).toEqual(labels(long));
  });
  it('is the likeliest, by a counter alone and with everything asked', () => {
    expect(labels(TalkFocus.unforced(['trade', praise, hearten], 3, []))).toEqual(['trade', 'Hearten']);
    expect(labels(TalkFocus.unforced([praise, hearten, asks[0]!], 3, [asks[0]!.id]))).toEqual(['Hearten', asks[0]!.label]);
  });
  it('is the likeliest first, after everything to ask and before what was asked already', () => {
    const again = { ...row('Ask again about the mill', 'wat_mill'), again: true } as Choice;
    const focus = TalkFocus.of([praise, again, hearten, jest, asks[1]!], { asked: [] });
    expect([focus.salient.map(c => c.label), focus.more.map(c => c.label)]).toEqual([
      ['Ask about the ford'], ['Jest', 'Hearten', 'Praise', 'Ask again about the mill']]);
  });
});

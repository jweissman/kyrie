import { describe, expect, it } from 'bun:test';
import { Travel } from '../src/session/travel';
import { Played } from './support/played';
import { Tiny } from './support/tiny';

// Up from a crypt, to somebody who has a word about each of two things done there, each word of a story of its own, as
// two situations staged at one church are.
class Church {
  static readonly coat = "'You left him his coat,' says Sam.";
  static readonly bell = "'The old bell,' says Sam.";
  // What he says of the coat is of what was done; or it is what he calls the company over to hear (bonds.kyr's
  // brings_up), once it has done that.
  static readonly calls = 'Initially Assert bringsUp(sam, tale). Initially Assert leadsTo(tale, yard).';
  static start(...did: string[]): Promise<Tiny> { return this.world('at(party, church) and owed()', did); }
  static called(...did: string[]): Promise<Tiny> {
    return this.world('bringingUp(sam, tale)', did, this.calls, ['bonds', 'conflict', 'inhabitants', 'belongings']);
  }
  private static async world(coat: string, did: string[], calls = '', horizon: string[] = []): Promise<Tiny> {
    const t = await Tiny.start(`Place crypt "the crypt" is room. Place church "the church" is room.
  Passage steps "the steps" is path between crypt and church taking 1 minute. Place yard "the yard" is room outdoors.
  Passage gate "the gate" is path between church and yard taking 1 minute.
  Person sam "Sam Cole" at church { Role "a priest". Ancestry human. Peaceable. Pronouns he. }
  Company party "You" of 1 at crypt. Relation left(group). Relation took(group). Relation looked(group).
  Action leave "Leave the coat" at crypt { Requires not left(actor). On success { Assert left(actor). } }
  Action take "Take the bell" at crypt { Requires not took(actor). On success { Assert took(actor). } }
  Action look "Look at the door" at church { Requires able(actor). On success { Assert looked(actor). } Result "Oak.". }
  Topic door with sam "Ask about the door" when true once { Says "'Oak,' says Sam. 'Why?'". On discuss { Assert looked(actor). } }
  Topic pine with sam "Say that it is pine" answering door when true { Says "'Oak,' says Sam.". }
  Entity tale: fact "Oak is hard.". Entity thanked: fact "You left the coat.".
  Observe oak at crypt as feature when looked(party) "The steps are oak as well." teaches tale.
  Query owed() means left(party) and not knows(party, thanked).
  Rule coat at church when ${coat} once says "${this.coat}" said by sam { }
  Rule bell at church when at(party, church) and took(party) once says "${this.bell}" said by sam { } ${calls}`, { horizon });
    for (const r of t.campaign.module.rules ?? []) {
      if (/__(coat|bell)$/.test(r.id)) { Object.assign(r, { installation: r.id }); }
    }
    await t.play(...did.length ? did : ['Leave the coat', 'Take the bell'], 'To the church');
    return t;
  }
  // A journey from the crypt to the yard, through the church.
  static out(t: Tiny) {
    return Travel.go({ campaign: t.campaign, perform: (c: string) => Played.leg(t.session, c) }, 't__yard');
  }
  // What the last command told of what happened.
  static told(t: Tiny): string[] {
    return (t.campaign.history.at(-1)!.perceptions ?? []).filter(p => p.kind === 'event').map(p => p.text);
  }
}

describe('one person says one thing unasked as the company comes in', () => {
  it('tells what is nearest to what the company has just done, and the other at its next act there', async () => {
    const t = await Church.start();
    expect(Church.told(t)).toEqual([Church.bell]);
    await t.play('Look at the door');
    expect(Church.told(t)).toEqual([Church.coat]);
    expect(Church.told(await Church.start('Take the bell', 'Leave the coat'))).toEqual([Church.coat]);
  });
  // A talk with them is an act there as any is: whoever had known the company, and had said so only as it talked with
  // them, had never said it at all (old-ties.test.ts).
  it('has it said at a talk with them, where that is the next act there', async () => {
    const t = await Church.start();
    await t.play('Ask about the door');
    expect([t.journey.latest, Church.told(t)]).toEqual([expect.stringContaining('Oak'), [Church.coat]]);
  });
  it('keeps the other for the next time, where the company goes first', async () => {
    const t = await Church.start();
    await t.play('To the crypt');
    expect(Church.told(t)).toEqual([]);
    await t.play('To the church');
    expect(Church.told(t)).toEqual([Church.coat]);
  });
  // Called over by a keeper who had thanked it in the same breath, a company had been told nothing more till it left.
  it('never keeps back what they have called the company over to hear', async () => {
    const called = await Church.called();
    expect(Church.told(called)).toEqual(expect.arrayContaining(['Sam Cole calls you over.', Church.coat]));
  });
  it('stops a journey for their word, and not for what they kept back of it the last time', async () => {
    // His question is there to be answered whenever they come, so that whatever he says stops them.
    const asked = ['To the church', 'Ask about the door', 'To the crypt', 'Leave the coat'];
    const fresh = await Church.start(...asked), kept = await Church.start(...asked, 'Take the bell');
    for (const t of [fresh, kept]) { await t.play('To the crypt'); }
    await fresh.play('Take the bell');
    const [stopped, past] = [await Church.out(fresh), await Church.out(kept)];
    expect([stopped.arrived, stopped.stopped, stopped.legs.length]).toEqual([false, 'The old bell', 1]);
    expect([past.arrived, past.legs.length, past.legs[0]!.told?.map(l => l.text)]).toEqual([true, 2, [Church.coat]]);
  });
});

import { describe, expect, it } from 'bun:test';
import { Tiny } from './support/tiny';

// Up from a crypt, to somebody who has a word about each of two things done there, each word of a story of its own, as
// two situations staged at one church are.
class Church {
  static readonly coat = "'You left him his coat,' says Sam.";
  static readonly bell = "'The old bell,' says Sam.";
  static async start(first = 'Leave the coat', last = 'Take the bell'): Promise<Tiny> {
    const t = await Tiny.start(`Place crypt "the crypt" is room. Place church "the church" is room.
  Passage steps "the steps" is path between crypt and church taking 1 minute.
  Person sam "Sam Cole" at church { Role "a priest". Ancestry human. Peaceable. Pronouns he. }
  Company party "You" of 1 at crypt. Relation left(group). Relation took(group). Relation looked(group).
  Action leave "Leave the coat" at crypt { Requires not left(actor). On success { Assert left(actor). } }
  Action take "Take the bell" at crypt { Requires not took(actor). On success { Assert took(actor). } }
  Action look "Look at the door" at church { Requires able(actor). On success { Assert looked(actor). } Result "Oak.". }
  Topic door with sam "Ask about the door" when true { Says "'Oak,' says Sam.". }
  Rule coat at church when at(party, church) and left(party) once says "${this.coat}" said by sam { }
  Rule bell at church when at(party, church) and took(party) once says "${this.bell}" said by sam { }`, { horizon: [] });
    for (const r of t.campaign.module.rules ?? []) {
      if (/coat|bell/.test(r.id)) { Object.assign(r, { installation: r.id }); }
    }
    await t.play(first, last, 'To the church');
    return t;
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
  it('keeps it past their answer to what the company asks them', async () => {
    const t = await Church.start();
    await t.play('Ask about the door');
    expect([t.journey.latest, Church.told(t)]).toEqual([expect.stringContaining('Oak'), []]);
    await t.play('Look at the door');
    expect(Church.told(t)).toEqual([Church.coat]);
  });
  it('keeps the other for the next time, where the company goes first', async () => {
    const t = await Church.start();
    await t.play('To the crypt');
    expect(Church.told(t)).toEqual([]);
    await t.play('To the church');
    expect(Church.told(t)).toEqual([Church.coat]);
  });
});

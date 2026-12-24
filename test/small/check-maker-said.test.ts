import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Patience } from '../../src/presentation/patience';
import { PlayerView } from '../../src/presentation/player-view';

// Who makes a check is said on its row, where it is not the one who plays (OR-10164, OR-10272; careful-reader-v3-6,
// P51: "Tell Morrow he has no right to the mill · likely · one try" was the player's row, and Wenna made the roll
// unannounced and failed it). The act's Kyr is the company's (actor: group, "Morrow hears you out"), and the rules give
// a company's check to the one of it best placed to make it (Checks.maker): so the roll stays hers, and the row says so
// before it is chosen, its odds hers ("· Wenna tries it · likely"). The roll's own line names her as it is made.
const yard = `
  Place yard "the yard" is room at 0, 0 outdoors.
  Person wat "Wat" at yard { Role "the gatekeeper". Ancestry human. Peaceable. Pronouns he. }
  Company party "You" of 2 at yard.
  Relation opened(group).
  Action plead(actor: group, keeper: group, site: place) "Plead with {keeper} to open the gate" {
    Requires able(actor) and at(actor, site) and at(keeper, site) and distinct(actor, keeper) and not opened(keeper).
    Resolve check(actor, persuasion, dc_hard) once.
    On success { Assert opened(keeper). }
    Result "{keeper} grumbles, and lifts the bar.".
    Otherwise "{keeper} will not hear of it.".
  }`;
// Morrow in his yard, warning the company off, and a word put to him that takes the last of his patience.
const held = `
  Place yard "the yard" is room at 0, 0 outdoors.
  Place lane "the lane" is room at 1, 0 outdoors.
  Passage gate "the gate" is path between lane and yard.
  Person morrow "Captain Morrow" at yard { Role "a sell-sword". Ancestry human. Calling warrior. Temperament territorial. Lair yard. }
  Company party "You" of 1 at lane.
  Entity right: fact "Morrow holds the mill by no right.".
  Relation heard(group, group). Relation gone(group).
  Action tell(actor: group, site: place) "Tell Morrow he has no right to the mill" {
    Requires able(actor) and at(actor, yard) and at(actor, site) and not heard(morrow, actor). Time 10 minutes.
    Resolve check(actor, persuasion, dc_hard) once.
    On success { Assert heard(morrow, actor). Assert gone(morrow). }
    On failure { Assert heard(morrow, actor). } }
  Action dig(actor: group, site: place) "Dig by the wheel" {
    Requires able(actor) and at(actor, yard) and at(actor, site). Time 10 minutes. }
  Goal false.`;
// The company, its charisma as given: the one who plays first.
const rolled = (charisma: number) => ({ strength: 12, dexterity: 12, constitution: 12, intelligence: 10, wisdom: 10,
  charisma });
const party = (gytha: number, wenna: number) => [{ name: 'Gytha', raceId: 'human', classId: 'warrior',
  rolled: rolled(gytha) }, { name: 'Wenna Hale', raceId: 'human', classId: 'warrior', rolled: rolled(wenna) }];
const plea = (t: Tiny) => PlayerView.choices(t.campaign).map(r => r.choice.name).find(n => /^Plead/.test(n))!;
describe('a check of the company', () => {
  it('says on its row who of it would make it, where it is not the one who plays', async () => {
    const t = await Tiny.start(yard, { party: party(6, 18), horizon: [] });
    expect(plea(t)).toMatch(
      /^Plead with Wat to open the gate · Wenna tries it · (sure|likely|an even chance|unlikely) · one try$/);
    t.journey.roll('fail');
    await t.play('Plead with Wat');
    const check = t.campaign.events.at(-1)!.combat.find(e => e.type === 'check')!;
    expect('actor' in check && t.campaign.readout.creatures.find(c => c.id === check.actor)?.name).toBe('Wenna Hale');
  });
  it('says nothing more where the one who plays would make it', async () => {
    const t = await Tiny.start(yard, { party: party(18, 6), horizon: [] });
    expect(plea(t)).not.toMatch(/tries it/);
  });
  it('says that failing means a fight, where a word takes the last of a warner\'s patience', async () => {
    const t = await Tiny.start(held, { party: party(12, 6).slice(0, 1), pages: true, horizon: ['conflict', 'inhabitants'] });
    await t.play('To the yard');
    const warned = Patience.of(t.campaign).warned!;
    const row = (label: string) => PlayerView.choices(t.campaign).find(r => r.choice.name.startsWith(label))!;
    expect(row('Tell Morrow').choice.name).toMatch(/ · fail, and you fight$/);
    const spends = (label: string) => {
      const { id } = row(label).choice;
      return Patience.spends({ warned, exits: [] }, { id, command: id, minutes: 10 });
    };
    expect([spends('Tell Morrow'), spends('Dig')]).toEqual([false, true]);
  });
});

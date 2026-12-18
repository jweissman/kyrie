import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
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
});

import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { MenuTree } from '../../src/frame/menu-tree';
import type { Frame } from '../../src/creation/protocol';

const shrine = `
  Place market "the market" is room outdoors.
  Place shrine "the shrine" is room.
  Passage lane "the lane" is path between shrine and market taking 2 minutes.
  Person ruth "Ruth Coll" at shrine {
    Role "priestess". Ancestry human. Peaceable. Pronouns she.
    Offers healing "a dressing, and a prayer said over it" for 2 coin.
    Offers lodging "a pallet by the fire" for 1 coin.
  }
  Topic well with ruth "Ask Ruth about the well" when true { Says "'Deep,' says Ruth.". }
  Topic stair with ruth "Ask Ruth about the walled stair" when true { Says "'Walled,' says Ruth.". }
  Topic adit with ruth "Ask Ruth what lies past the adit" when true { Says "'Dark,' says Ruth.". }
  Topic bell with ruth "Ask Ruth about the bell" when true { Says "'It rang once,' says Ruth.". }
  Company party "You" of 1 at market.
  Initially Set quantity(party, gold) to 10.
  Goal false.`;
// The rows of the talk's first page as every client is asked them.
const talk = (t: Tiny): string[] => {
  const frame = MenuTree.framed({ screen: t.screen, leaf: t.leaf } as Frame) as Frame;
  const who = t.screen.people.find(p => /ruth/.test(p.id))!.id;
  return MenuTree.question(frame, { kind: 'talk', with: who, page: 0, trading: false }).talk!.rows.map(r => r.label);
};
const come = async (hour: string): Promise<Tiny> => {
  const t = await Tiny.start(shrine, { horizon: ['care', 'needs', 'services', 'belongings'], unread: true });
  await t.play(`=${hour}`);
  await t.play('To the shrine');
  return t;
};
// A talk led for a bed opens on the bed (OR-10894; the phone run of 28 December, P141 to P146: the market-place said "a
// bed for the night" of the shrine, and there the pallet was three pages into the talk, inside Trade). And beside its
// host the page's row is the bed itself, at its price, where it had been the talk about it (OR-13283).
describe('a bed at night', () => {
  it('is a row of the page at one press, with its price and its supper, and the first row of its host\'s talk', async () => {
    const t = await come('21:30');
    expect(t.glance.acts.map(a => [a.label, a.why, a.note]))
      .toContainEqual(['Take a pallet by the fire · 1 coin', 'night', 'until morning · supper with it']);
    expect(talk(t)[0]).toMatch(/^Take a pallet by the fire/);
    expect(talk(t).length).toBeLessThanOrEqual(4);
  });
  it('is under Trade by day, what there is to ask first', async () => {
    const t = await come('09:00');
    expect(talk(t)[0]).toBe('Ask Ruth about the well');
    expect(talk(t).join(' ')).not.toContain('pallet');
  });
});
// A keeper shown the rotten bar had said "Tonight's bed is paid for", in a town whose only bed is the shrine's: no row
// of his was a bed, and at night the page led to the shrine's, for coin (the blind returner of 27 December, P73 and
// P204 to P212; OR-12602).
const owed = shrine.replaceAll('is room', 'is room within ley').replace('Goal false.', `
  Place ley "Ley" is settlement.
  Place inn "the inn" is room within ley.
  Passage inn_door "the inn door" is doorway between inn and market taking 1 minute.
  Person aiden "Aiden" at inn { Role "salter". Ancestry human. Peaceable. Pronouns she. Buys crown_kind for 20 coin. }
  Kind crown_kind "a bronze crown" is gear worth 30 weighing 1 described "A dented crown of bronze.".
  Item crown "the bronze crown" is crown_kind at market.
  Topic work with aiden "Ask Aiden what work there is" when true { Says "'None,' says Aiden.". }
  Topic salt with aiden "Ask Aiden about the salt" when true { Says "'Dear,' says Aiden.". }
  Initially Assert onTheHouse(aiden, party).
  Goal false.`);
describe('a bed given', () => {
  const night = async (): Promise<Tiny> => {
    const t = await Tiny.start(owed, { horizon: ['care', 'needs', 'services', 'belongings'], unread: true });
    await t.play('^Take$', '=21:30');
    return t;
  };
  const beds = (t: Tiny) => t.glance.acts.map(a => a.label).filter(l => /a bed/.test(l));
  it('is what the page leads to at night, from the street and from beside the pallet that is paid for', async () => {
    const t = await night();
    expect(beds(t)).toEqual(['To the inn, for a bed and supper']);
    await t.play('^To the shrine');
    expect(beds(t)).toEqual(['To the inn, for a bed and supper']);
  });
  it('is the first row of the talk with whoever gives it, before what they buy, and is slept in once for no coin', async () => {
    const t = await night();
    await t.play('^To the inn');
    const frame = MenuTree.framed({ screen: t.screen, leaf: t.leaf } as Frame) as Frame;
    const said = MenuTree.question(frame, { kind: 'talk', with: 't__aiden', page: 0, trading: false }).talk!.rows;
    expect(said.map(r => r.label)).toEqual(['Take the bed Aiden has kept for you', 'Trade', 'Ask what work there is',
      'Ask about the salt']);
    await t.play('^Take the bed Aiden has kept for you');
    const again = t.session.campaign.offered().some(o => o.id.startsWith('take_lodging'));
    expect([t.screen.purse.coin, t.screen.expedition.daylight, again]).toEqual([10, 'day', false]);
  });
});

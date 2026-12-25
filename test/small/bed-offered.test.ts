import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { MenuTree } from '../../src/frame/menu-tree';
import type { Frame } from '../../src/creation/protocol';

const shrine = `
  Place market "the market" is room at 1, 0 outdoors.
  Place shrine "the shrine" is room at 0, 0.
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
  const t = await Tiny.start(shrine, { horizon: ['care', 'needs', 'services', 'belongings'] });
  await t.play(`=${hour}`);
  await t.play('To the shrine');
  return t;
};
// A talk led for a bed opens on the bed (OR-10894; the phone run of 28 December, P141 to P146: the market-place said "a
// bed for the night" of the shrine, and there the pallet was three pages into the talk, inside Trade).
describe('a bed at night', () => {
  it('is the first row of the talk the company is led to for it, at one press', async () => {
    const t = await come('21:30');
    expect(t.glance.acts.map(a => [a.label, a.why, a.note]))
      .toContainEqual(['Talk to Ruth Coll about a bed and supper', 'night', 'for the night: take a pallet by the fire, 1 coin']);
    expect(talk(t)[0]).toMatch(/^Take a pallet by the fire/);
    expect(talk(t).length).toBeLessThanOrEqual(4);
  });
  it('is under Trade by day, what there is to ask first', async () => {
    const t = await come('09:00');
    expect(talk(t)[0]).toBe('Ask Ruth about the well');
    expect(talk(t).join(' ')).not.toContain('pallet');
  });
});

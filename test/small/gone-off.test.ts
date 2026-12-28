import { describe, expect, it } from 'bun:test';
import { ToldConsequences } from '../../src/presentation/told-consequences';
import { Tiny } from '../support/tiny';

// Someone who goes off while the company waits is told of (GoneOff, OR-11382): the hour's waiting had said only that an
// hour passed, and the page after it had nobody there.
describe('whoever goes off while the company stays', () => {
  const world = (rules: string, more = '') => Tiny.start(`
    Place yard "The yard" is room.
    Place barn "the barn" is room.
    Passage door "the barn door" is door between yard and barn.
    Company party "You" of 1 at yard.
    Person kit "Kit" at yard { Role "a groom". Ancestry human. }
    Person gault "Gault" at yard { Role "a farrier". Ancestry human. }
    ${more}
    ${rules}
    Goal false.`, { horizon: ['inhabitants', 'probing'], party: [{ name: 'Hild', raceId: 'human', classId: 'warrior' }] });
  const off = (who: string) => `Assert at(${who}, barn).`;
  type World = Awaited<ReturnType<typeof world>>;
  const told = (t: World) => ToldConsequences.of(t.campaign, t.campaign.history.at(-1)!).map(l => l.text);
  it('is told in one sentence, however many go, and once', async () => {
    const t = await world(`Rule leave when watch(clock) >= 1 and at(kit, yard) { ${off('kit')} ${off('gault')} }`);
    await t.play('Wait a while');
    expect(told(t)).toEqual([expect.stringMatching(/^(Kit and Gault|Gault and Kit) go off\.$/)]);
    await t.play('Wait a while');
    expect(told(t)).toEqual([]);
  }, 20000);
  // The offal cart at Wrayford, and the two dead laid in it (the observer, 25 December, 6 of 12 in 4,584 presses).
  it('is a thing gone, where it is a thing', async () => {
    const t = await world(`Rule leave when watch(clock) >= 1 and at(cart, yard) { Assert at(cart, barn). ${off('kit')} }`,
      'Item cart "the offal cart" is cloak_pin at yard.');
    await t.play('Wait a while');
    expect(told(t)).toEqual(['Kit goes off; the offal cart is gone.']);
  }, 20000);
  // As the cart at Wrayford is declared, and the dead: neither is an item, and neither was told of.
  it('is told of whatever kind of thing it is', async () => {
    const t = await world(
      'Rule leave when watch(clock) >= 1 and at(cart, yard) { Assert at(cart, barn). Assert at(joss, barn). }',
      `Thing cart "the offal cart" at yard { State waiting "A cart stands here.". }
      Thing joss "Joss Wilder" at yard is scenery { State lying "Joss Wilder lies here.". }
      Initially Assert state(cart, waiting). Initially Assert state(joss, lying).`);
    await t.play('Wait a while');
    expect(told(t)).toEqual([
      expect.stringMatching(/^(The offal cart and Joss Wilder|Joss Wilder and the offal cart) are gone\.$/)]);
  }, 20000);
  it('is a thing gone with what lay in it', async () => {
    const t = await world('Rule leave when watch(clock) >= 1 and at(cart, yard) { Assert at(cart, barn). }',
      `Thing cart "the offal cart" at yard { State waiting "A cart stands here.". }
      Initially Assert state(cart, waiting). Item pole "a pole" is cloak_pin nowhere. Initially Assert inside(pole, cart).`);
    await t.play('Wait a while');
    expect(told(t)).toEqual(['The offal cart is gone, with the pole in it.']);
  }, 20000);
  it('is said to go somewhere only where the company knows the place', async () => {
    const t = await world(`Rule leave when watch(clock) >= 1 and at(kit, yard) { ${off('kit')} }`,
      'Initially Assert been(party, barn).');
    await t.play('Wait a while');
    expect(told(t)).toEqual(['Kit goes off to the barn.']);
  }, 20000);
  it('is not told again where the world\'s own words say it', async () => {
    const t = await world(`Rule leave when watch(clock) >= 1 and at(kit, yard) says "The groom takes the bay out." {
      ${off('kit')} }`);
    await t.play('Wait a while');
    expect(told(t)).toEqual([]);
    expect(t.campaign.history.at(-1)!.consequences?.map(c => [c.kind, c.handled])).toEqual([['gone-off', 'covered']]);
  }, 20000);
  // "He is gone into the bracken before the whistle comes again", and under it "The boy, a boy of ten with a hare in a
  // snare goes off": a silent rule moves him on what the act wrote (the careful reader's P42, OR-12951).
  const seller = `Person boy "the boy" at yard { Role "a boy of ten with a hare in a snare" when not sold(party).
      Role "a thin boy of ten". Ancestry human. Pronouns he. }
    Relation sold(group).
    Topic buy with boy "Buy the hare" when not sold(actor) once {
      Says "He takes the coin, and is gone into the bracken.". On discuss { Assert sold(actor). } }`;
  it('is told once, by the act whose own words tell it, where a rule sends them on what it wrote', async () => {
    const t = await world(`Rule on when sold(party) and at(boy, yard) { ${off('boy')} }`, seller);
    await t.play('Buy the hare');
    expect(t.campaign.world.one('at', 't__boy')).toBe('t__barn');
    expect(told(t)).toEqual([]);
    expect(t.campaign.history.at(-1)!.consequences?.find(c => c.kind === 'gone-off'))
      .toMatchObject({ handled: 'covered', witness: expect.stringMatching(/^act:/) });
  }, 20000);
  it('is told by their name alone, without what they were as they went', async () => {
    const t = await world(`Rule on when watch(clock) >= 1 and at(boy, yard) { ${off('boy')} }`, seller);
    await t.play('Wait a while');
    expect(told(t)).toEqual(['The boy goes off.']);
  }, 20000);
});

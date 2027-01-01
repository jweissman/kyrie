import { describe, expect, it } from 'bun:test';
import { Tiny } from '../../support/tiny';
import { CombatProjection } from '../../../src/combat-projection';
import { CanonRuntime } from '../../../src/canon/canon-runtime';
import type { Creature } from '../../../src/creature';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Character › The black cards, the fourth and
// fifth (the owner, 29 November, night: "I've got new cards … Aphrodite and Winter"; assets/aphrodite.png and
// assets/winter.png). Each is a charm of the catalog (data/catalog/items/arcana.json) as the three are: a quality one
// higher carried and two worn, and a technique lent once a day at a cost in blood. Its price and its gift are Kyr's
// (data/rules/arcana.kyr), each proved in a fragment on the arcana's own horizon (as the-black-cards.pin).
const yard = 'Place yard "the yard" is room outdoors. Place lane "the lane" is room outdoors. '
  + 'Passage gate "the gate" is door between yard and lane. Company party "You" of 1 at yard. Goal false.';
const one = (gear: string[]) => [{ name: 'Aud', raceId: 'human' as const, classId: 'warrior' as const, gear }];
async function holding(gear: string[], more = '') {
  return Tiny.start(`${yard} ${more}`, { horizon: ['arcana'], party: one(gear), seed: 'black' });
}
const aud = (t: Tiny): Creature => t.campaign.readout.creatures[0]!;
const n = (t: Tiny, name: string, ...args: string[]) => t.world.number({ kind: 'call', name, args });
const holds = (t: Tiny, name: string, ...args: string[]) => t.world.test({ kind: 'call', name, args });
async function hours(t: Tiny, count: number) { for (let i = 0; i < count; i++) { await t.play('Wait an hour'); } }
describe('Character › Aphrodite and Winter', () => {
  it('raise charisma and wisdom, one carried and two worn, and lend the Fair Face and the Long Frost', async () => {
    const worn = await holding(['aphrodite', 'winter']), bare = await holding([]);
    const q = (t: Tiny, k: 'charisma' | 'wisdom') => t.campaign.catalog.quality(aud(t), k);
    expect(q(worn, 'charisma') - q(bare, 'charisma')).toBe(2);
    expect(q(worn, 'wisdom') - q(bare, 'wisdom')).toBe(1);
    expect(CombatProjection.fighter(worn.campaign.catalog, aud(worn), 'fighters').abilities)
      .toEqual(expect.arrayContaining(['fair_face', 'long_frost']));
    const techniques = Object.fromEntries(CanonRuntime.abilities().map(a => [a.id, a]));
    for (const id of ['fair_face', 'long_frost']) {
      expect(techniques[id]!.uses).toBe(1);
      expect(JSON.stringify(techniques[id]!.effects.at(-1))).toContain('"self"');
    }
  });
  it('Aphrodite: every eye is on you, and whoever knows you forgives you once you are out of sight', async () => {
    const people = 'Person watch "the watchman" at yard { Role "a watchman". Peaceable. } '
      + 'Person sour "Sour Meg" at lane { Role "a washerwoman". Peaceable. } '
      + 'Person rook "Rook" at yard { Role "a drover". Peaceable. } '
      + 'Initially Assert unseen(party, watch). Initially Assert hostile(sour, party). '
      + 'Initially Assert acquainted(sour, party). '
      + 'Initially Assert willing(rook, party).';
    const t = await holding(['aphrodite'], people), none = await holding([], people);
    await t.play('Wait an hour'); await none.play('Wait an hour');
    expect(holds(t, 'unseen', 'party', 't__watch')).toBe(false);
    expect(holds(t, 'hostile', 't__sour', 'party')).toBe(false);
    // Her jealousy is of a companion already beside you: with none, the willing stay willing.
    expect(holds(t, 'willing', 't__rook', 'party')).toBe(true);
    expect([holds(none, 'unseen', 'party', 't__watch'), holds(none, 'hostile', 't__sour', 'party')])
      .toEqual([true, true]);
  }, 30000);
  it('Winter: a ration spoils each day, none will join, and the cold keeps you awake', async () => {
    const more = 'Person rook "Rook" at yard { Role "a drover". Peaceable. } Initially Assert willing(rook, party). '
      + 'Initially Set quantity(party, rations) to 5. Initially Assert sleeps(party).';
    const t = await holding(['winter'], more), none = await holding([], more);
    await t.play('Wait an hour');
    expect(holds(t, 'willing', 't__rook', 'party')).toBe(false);
    await hours(t, 24); await hours(none, 25);
    // One more gone than a company without it eats: the day's spoiling.
    expect(n(none, 'quantity', 'party', 'rations') - n(t, 'quantity', 'party', 'rations')).toBe(1);
    expect(holds(t, 'weary', 'party')).toBe(false);
    expect([holds(none, 'willing', 't__rook', 'party'), holds(none, 'weary', 'party')]).toEqual([true, true]);
  }, 30000);
  // OR-14227: "Giles Hale sees who already walks beside you, and stays behind", and seven more, on a stair under the
  // church, of whom the company had met nobody.
  it('are said to keep off whoever has met the company and sees it there, and nobody else', async () => {
    const more = ['rook "Rook" at yard', 'wren "Wren" at yard', 'sour "Sour Meg" at lane']
      .map(p => `Person ${p} { Role "a drover". Peaceable. } Initially Assert willing(${p.split(' ')[0]}, party).`).join(' ')
      + ' Initially Assert acquainted(rook, party). Initially Assert acquainted(sour, party).';
    const willing = (t: Tiny) => ['rook', 'wren', 'sour'].filter(w => holds(t, 'willing', `t__${w}`, 'party'));
    const jealous = await Tiny.start(`${yard.replace('of 1', 'of 2')} ${more}`, { horizon: ['arcana'], seed: 'black',
      party: [...one(['aphrodite']), { ...one([])[0]!, name: 'Bet' }] });
    const c = jealous.campaign, beside = { kind: 'call' as const, name: 'companion', args: [c.readout.creatures[1]!.id] };
    c.commitWorld(c.world.apply([{ kind: 'assert', call: beside }]));
    for (const [t, said] of [[jealous, 'Rook sees who already walks beside you, and stays behind.'],
      [await holding(['winter'], more), 'Rook feels the cold on you, and keeps their distance.']] as const) {
      await t.play('Wait an hour');
      expect(willing(t)).toEqual([]);
      // Each line is in the journal twice, as said and as logged.
      expect([...new Set(t.journey.latest.match(/[A-Z][a-z]+( Meg)? (sees who|feels the)[^.]*\./g))]).toEqual([said]);
    }
  }, 30000);
});

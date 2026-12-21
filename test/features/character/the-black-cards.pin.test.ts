import { describe, expect, it } from 'bun:test';
import { Tiny } from '../../support/tiny';
import { CombatProjection } from '../../../src/combat-projection';
import { CanonRuntime } from '../../../src/canon/canon-runtime';
import type { Creature } from '../../../src/creature';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Character › The black cards (the owner, 29 November,
// late: three "forbidden" cards, assets/cards.png, "they offer two negatives along with an unusual perk … permanently
// improve a stat just from carrying it; but also give a significant boost in battle"; register OR-2531, OR-2580;
// doc/design/arcana-2026-11-29.md (archived: docs-prune-2026-12-28)). Each card is a thing of the catalog and a charm
// (data/catalog/items/arcana.json):
// carried, a quality one higher, worn two; and a battle technique lent while it is carried, once a day at a cost in
// blood. Its price and its gift are Kyr's (data/rules/arcana.kyr), each proved here in a fragment on the arcana's own
// horizon: the kernel, food and sleep, care, belongings, and the arcana.
const yard = 'Place yard "the yard" is room at 0, 0 outdoors. Place lane "the lane" is room at 1, 0 outdoors. '
  + 'Passage gate "the gate" is door between yard and lane. Company party "You" of 1 at yard. Goal false.';
const one = (gear: string[]) => [{ name: 'Aud', raceId: 'human' as const, classId: 'warrior' as const, gear }];
async function holding(gear: string[], more = '') {
  return Tiny.start(`${yard} ${more}`, { horizon: ['arcana'], party: one(gear), seed: 'black' });
}
const aud = (t: Tiny): Creature => t.campaign.readout.creatures[0]!;
const n = (t: Tiny, name: string, ...args: string[]) => t.world.number({ kind: 'call', name, args });
const holds = (t: Tiny, name: string, ...args: string[]) => t.world.test({ kind: 'call', name, args });
async function hours(t: Tiny, count: number) { for (let i = 0; i < count; i++) { await t.play('Wait an hour'); } }
const quality = (t: Tiny, q: 'charisma' | 'strength' | 'constitution' | 'dexterity') =>
  t.campaign.catalog.quality(aud(t), q);
describe('Character › The black cards', () => {
  it('raises a quality by one carried and by two worn, and lends its technique in a fight, once a day at a cost', async () => {
    // The first card in the gear is worn in the charm slot; the second is only carried.
    const worn = await holding(['masked_heart', 'horned_bride']), bare = await holding([]);
    expect(quality(worn, 'charisma') - quality(bare, 'charisma')).toBe(2);
    expect(quality(worn, 'strength') - quality(bare, 'strength')).toBe(1);
    const fighter = CombatProjection.fighter(worn.campaign.catalog, aud(worn), 'fighters');
    expect(fighter.abilities).toEqual(expect.arrayContaining(['borrowed_face', 'brides_due']));
    expect(CombatProjection.fighter(bare.campaign.catalog, aud(bare), 'fighters').abilities)
      .not.toContain('borrowed_face');
    const techniques = Object.fromEntries(CanonRuntime.abilities().map(a => [a.id, a]));
    for (const id of ['borrowed_face', 'brides_due', 'the_kindling']) {
      const a = techniques[id]!;
      expect(a.uses).toBe(1);
      // Its cost is its own blood: the last of its effects falls on the one who uses it.
      expect(JSON.stringify(a.effects.at(-1))).toContain('"self"');
    }
    expect(JSON.stringify(techniques.brides_due!.effects[0])).toContain('2d8');
  });
  it('is learnt carried three days: what it raises is raised for good, once', async () => {
    const t = await holding(['bonfire']), before = aud(t).base.constitution;
    expect(t.journey.choices().some(c => /Take to heart what the Bonfire/.test(c.label))).toBe(false);
    await hours(t, 71);
    expect(t.journey.choices().some(c => /Take to heart what the Bonfire/.test(c.label))).toBe(false);
    await hours(t, 2);
    await t.play('Pack › Aud: Take to heart what the Bonfire has taught');
    expect(aud(t).base.constitution).toBe(before + 1);
    expect(t.journey.choices().some(c => /Take to heart/.test(c.label))).toBe(false);
  }, 30000);
  it('the Masked Heart: a coin a day, none will follow, and no grudge outlasts the company\'s leaving', async () => {
    const people = 'Person rook "Rook" at yard { Role "a drover". Peaceable. } '
      + 'Person sour "Sour Meg" at lane { Role "a washerwoman". Peaceable. } '
      + 'Initially Assert willing(rook, party). Initially Assert hostile(sour, party). Initially Set quantity(party, gold) to 5.';
    const t = await holding(['masked_heart'], people);
    await t.play('Wait an hour');
    expect(holds(t, 'willing', 't__rook', 'party')).toBe(false);
    expect(holds(t, 'hostile', 't__sour', 'party')).toBe(false);
    await hours(t, 24);
    expect(n(t, 'quantity', 'party', 'gold')).toBe(4);
    const none = await holding([], people);
    await hours(none, 25);
    expect([holds(none, 'willing', 't__rook', 'party'), holds(none, 'hostile', 't__sour', 'party'),
      n(none, 'quantity', 'party', 'gold')]).toEqual([true, true, 5]);
  }, 30000);
  it('the Horned Bride: she eats twice, none who sees her yields, and she keeps the watch', async () => {
    const more = 'Person band "the Spicers" at yard { Role "a gang". Peaceable. } Initially Assert yields(band). '
      + 'Initially Assert hostile(band, party). '
      + 'Initially Assert eats(party). Initially Set nextMeal(party) to 144. Initially Assert sleeps(party).';
    const t = await holding(['horned_bride'], more);
    await t.play('Wait an hour');
    expect(holds(t, 'yields', 't__band')).toBe(false);
    expect(n(t, 'nextMeal', 'party')).toBeLessThanOrEqual(n(t, 'watch', 'clock') + 72);
    await hours(t, 20);
    expect(holds(t, 'weary', 'party')).toBe(false);
    const none = await holding([], more);
    await hours(none, 20);
    expect([holds(none, 'yields', 't__band'), holds(none, 'weary', 'party')]).toEqual([true, true]);
  }, 30000);
  it('the Bonfire: a fever, it will not be hidden, and it burns in the dark', async () => {
    const more = 'Person watch "the watchman" at yard { Role "a watchman". Peaceable. } Initially Assert unseen(party, watch). '
      + 'Initially Assert sleeps(party).';
    const t = await holding(['bonfire'], more), none = await holding([], more);
    // Its light is the card's from the first, before anyone acts (OR-7987).
    expect(holds(t, 'capable', 'party', 'light')).toBe(true);
    await t.play('Wait an hour');
    expect(holds(t, 'unseen', 'party', 't__watch')).toBe(false);
    expect(holds(t, 'capable', 'party', 'light')).toBe(true);
    await hours(t, 12); await hours(none, 12);
    expect([holds(t, 'weary', 'party'), holds(none, 'weary', 'party')]).toEqual([true, false]);
    expect([holds(none, 'unseen', 'party', 't__watch'), holds(none, 'capable', 'party', 'light')]).toEqual([true, false]);
  }, 30000);
});

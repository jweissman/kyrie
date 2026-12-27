import { describe, expect, it } from 'bun:test';
import { Tiny } from '../../support/tiny';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Character › A card in the book (the owner, 29
// November: a charm "able to be slotted into any tier of your personal character book … skills, abilities,
// spells/effects, 'legend' … and maybe a fifth"; register OR-2581;
// doc/design/arcana-2026-11-29.md (archived: docs-prune-2026-12-28)). The book's five
// tiers, left to right: skills, abilities, spells and effects, legend, and bonds. A card is set in one tier of its
// bearer's book, one card to a tier, by a row on the character's own page (data/rules/arcana.kyr's slot_card), and
// what it does there is shaded by the tier: a skill, a knack, its first price held off, its second turned to a name.
// (Bonds, a pledge no table can take, is the window table's: test/features/pleasure/fog.pin.)
const yard = 'Place yard "the yard" is room outdoors. Company party "You" of 1 at yard. '
  + 'Person rook "Rook" at yard { Role "a drover". Peaceable. } Initially Set quantity(party, gold) to 5. Goal false.';
async function bearer(gear = ['masked_heart', 'the_fool']) {
  return Tiny.start(yard, { horizon: ['arcana'], seed: 'book',
    party: [{ name: 'Aud', raceId: 'human', classId: 'warrior', gear }] });
}
const holds = (t: Tiny, name: string, ...args: string[]) => t.world.test({ kind: 'call', name, args });
const rows = (t: Tiny) => t.journey.choices().map(c => c.label).filter(l => /^Pack › (Set|Take)/.test(l));
async function hours(t: Tiny, count: number) { for (let i = 0; i < count; i++) { await t.play('Wait an hour'); } }
describe('Character › A card in the book', () => {
  it('offers each card in each of the five tiers on its bearer\'s page, one card to a tier', async () => {
    const t = await bearer();
    expect(rows(t)).toEqual(expect.arrayContaining(['skills', 'abilities', 'spells and effects', 'legend', 'bonds']
      .map(tier => `Pack › Set the Masked Heart in ${tier}`)));
    await t.play('Pack › Set the Masked Heart in skills');
    expect(rows(t)).not.toContain('Pack › Set the Fool in skills');
    expect(rows(t)).not.toContain('Pack › Set the Masked Heart in abilities');
    expect(rows(t)).toContain('Pack › Set the Fool in abilities');
    await t.play('Pack › Take the Masked Heart out of skills');
    expect(rows(t)).toContain('Pack › Set the Fool in skills');
  });
  // A card with nothing to give there is offered in none: a card of Time had been in all five, and did nothing in any
  // (OR-12415).
  it('offers a card in no tier where it would do nothing', async () => {
    const t = await bearer(['lesser_time', 'the_fool']);
    expect(rows(t).filter(r => /Time/.test(r))).toEqual([]);
    expect(rows(t)).toEqual(expect.arrayContaining(['skills', 'abilities', 'legend'].map(x => `Pack › Set the Fool in ${x}`)));
    expect(rows(t).filter(r => /the Fool in (bonds|spells)/.test(r))).toEqual([]);
  });
  it('in skills gives its skill, and in abilities its knack, for as long as it is set there', async () => {
    const t = await bearer();
    expect([holds(t, 'capable', 'party', 'deception'), holds(t, 'capable', 'party', 'climbing')]).toEqual([false, false]);
    await t.play('Pack › Set the Masked Heart in skills');
    await t.play('Pack › Set the Fool in abilities');
    expect(t.journey.latest).toContain('Set there, the company has Climbing.');
    await t.play('Wait a while');
    expect([holds(t, 'capable', 'party', 'deception'), holds(t, 'capable', 'party', 'climbing')]).toEqual([true, true]);
    await t.play('Pack › Take the Masked Heart out of skills');
    await t.play('Wait a while');
    expect(holds(t, 'capable', 'party', 'deception')).toBe(false);
  });
  it('in spells and effects holds off its first price, and in legend turns its second to a name', async () => {
    const spells = await bearer(['masked_heart']);
    await spells.play('Pack › Set the Masked Heart in spells and effects');
    await hours(spells, 25);
    expect(spells.world.number({ kind: 'call', name: 'quantity', args: ['party', 'gold'] })).toBe(5);
    const legend = await Tiny.start(`${yard} Initially Assert willing(rook, party).`, { horizon: ['arcana'], seed: 'book',
      party: [{ name: 'Aud', raceId: 'human', classId: 'warrior', gear: ['masked_heart'] }] });
    await legend.play('Pack › Set the Masked Heart in legend');
    await legend.play('Wait a while');
    expect(holds(legend, 'willing', 't__rook', 'party')).toBe(true);
    const said = legend.campaign.history.flatMap(h => (h.perceptions ?? []).map(p => p.text)).join(' ');
    expect(said).toContain('Rook has heard of someone who wears faces');
  });
});

import { describe, expect, it } from 'bun:test';
import { Tiny } from '../../support/tiny';
import type { Creature } from '../../../src/creature';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Character › The Major Arcana (the owner and the
// lead, 1 December; doc/design/direction-2026-12-01-perks.md (archived: docs-prune-2026-12-28), the Major Arcana;
// register OR-6087). Each card carried
// gives a gift that is a new verb or a perception, and binds its holder with a drawback that is a rule of the life
// while it is held, never a number: both are Kyr's (data/rules/arcana.kyr), and only a card whose two halves hold is
// dealt at the making (CardDraw). Five of them proved here, each against the same fragment without it, on the arcana's
// own horizon: the gift changes what the company can do, and so does the drawback.
const yard = 'Place yard "the yard" is room outdoors. Place lane "the lane" is room outdoors. '
  + 'Passage gate "the gate" is door between yard and lane.';
const party = (n: number, classId: 'warrior' | 'thief', gear: string[]) => Array.from({ length: n }, (_, i) => ({
  name: ['Aud', 'Bryn', 'Cael'][i]!, raceId: 'human' as const, classId, ...i ? {} : { gear } }));
async function holding(gear: string[], more = '', o: { n?: number; classId?: 'warrior' | 'thief'; also?: string[] } = {}) {
  const n = o.n ?? 1;
  return Tiny.start(`${yard} Company party "You" of ${n} at yard. ${more} Goal false.`,
    { horizon: ['arcana', ...o.also ?? []], party: party(n, o.classId ?? 'warrior', gear), seed: 'major' });
}
const aud = (t: Tiny): Creature => t.campaign.readout.creatures[0]!;
const holds = (t: Tiny, name: string, ...args: string[]) => t.world.test({ kind: 'call', name, args });
const offered = (t: Tiny, words: RegExp) => t.journey.choices().some(c => words.test(c.label));
const attacks = (t: Tiny, foe: string) => t.journey.choices().some(c => c.command === `attack(t__${foe})`);
async function both(gear: string, more = '', o: Parameters<typeof holding>[2] = {}): Promise<[Tiny, Tiny]> {
  const t = await holding([gear], more, o), none = await holding([], more, o);
  await t.play('Wait an hour'); await none.play('Wait an hour');
  return [t, none];
}
describe('Character › The Major Arcana', () => {
  it('the Sun: never benighted, and never unseen', async () => {
    const [t, none] = await both('arcanum_sun', 'Initially Assert unlit(yard).', { classId: 'thief' });
    expect([holds(t, 'benighted', 'party'), holds(none, 'benighted', 'party')]).toEqual([false, true]);
    // A thief knows how to go unseen; holding the Sun, the company cannot.
    expect([holds(t, 'capable', 'party', 'stealth'), holds(none, 'capable', 'party', 'stealth')]).toEqual([false, true]);
  }, 30000);
  it('the Hermit: alone, the hidden is seen; and a third companion is turned away', async () => {
    const [t, none] = await both('arcanum_hermit');
    expect([holds(t, 'capable', 'party', 'perception'), holds(none, 'capable', 'party', 'perception')])
      .toEqual([true, false]);
    const rook = 'Person rook "Rook" at yard { Role "a drover". Peaceable. } Initially Assert willing(rook, party).';
    const [three, others] = await both('arcanum_hermit', rook, { n: 3 });
    expect([holds(three, 'willing', 't__rook', 'party'), holds(others, 'willing', 't__rook', 'party')])
      .toEqual([false, true]);
    // In company, the Hermit's sight is gone.
    expect(holds(three, 'capable', 'party', 'perception')).toBe(false);
  }, 30000);
  it('Strength: a beast lets you be, and you never strike first at one', async () => {
    const wolf = 'Person wolf "a grey wolf" at yard { Role "a wolf of the hills". Species wolf. }';
    const [t, none] = await both('arcanum_strength', wolf);
    expect([holds(t, 'tolerates', 't__wolf', 'party'), holds(none, 'tolerates', 't__wolf', 'party')])
      .toEqual([true, false]);
    expect([attacks(t, 'wolf'), attacks(none, 'wolf')]).toEqual([false, true]);
  }, 30000);
  it('the Hierophant: a shrine kept as kin, with no offering; and a vow of peace', async () => {
    const shrine = 'Entity stone: shrine "the standing stone". Initially Assert at(stone, yard). '
      + 'Initially Assert shrineOf(stone, faith_light). Initially Set offering(stone) to 2. '
      + 'Person brute "a brute" at yard { Role "a brute with a club". }';
    // The shrine's act is the shrines' own (data/rules/devotion.kyr), read on their horizon.
    const [t, none] = await both('arcanum_hierophant', shrine, { also: ['devotion'] });
    const kin = /^Keep the observance at the standing stone/;
    expect([offered(t, kin), offered(none, kin)]).toEqual([true, false]);
    // No coin, no offering: only the card keeps the observance.
    expect(offered(none, /^Leave an offering/)).toBe(false);
    await t.play('Keep the observance at the standing stone as one of its own');
    expect(aud(t).state.conditions.some(c => c.id === 'favor_light')).toBe(true);
    expect([attacks(t, 'brute'), attacks(none, 'brute')]).toEqual([false, true]);
  }, 30000);
  it('the Fool: lands on their feet, and never learns a place', async () => {
    const t = await holding(['the_fool']), none = await holding([]);
    expect(t.campaign.catalog.quality(aud(t), 'dexterity') - none.campaign.catalog.quality(aud(none), 'dexterity'))
      .toBe(2);
    for (const x of [t, none]) { await x.play('To the lane'); }
    expect([holds(t, 'been', 'party', 't__yard'), holds(none, 'been', 'party', 't__yard')]).toEqual([false, true]);
  }, 30000);
  // A stair of a perilous place, and a place told of, are kept: "go down the stair" was met on it and held again at the
  // first step off it, and a led life went up and down one stair sixty presses (OR-12971).
  it('the Fool: keeps a perilous place, and one the company was told of', async () => {
    const t = await holding(['the_fool'], 'Place hole "the hole" is room outdoors. '
      + 'Passage sill "the sill" is door between lane and hole. Initially Assert peril(hole). Entity word: fact "The lane is here.". '
      + 'Initially Assert established(word). Initially Assert knows(party, word). Initially Assert leadsTo(word, lane).');
    for (const to of ['To the lane', 'To the hole', 'To the lane', 'To the yard']) { await t.play(to); }
    expect(['yard', 'lane', 'hole'].filter(p => holds(t, 'been', 'party', `t__${p}`))).toEqual(['yard', 'lane', 'hole']);
    await t.play('To the lane');
    expect(holds(t, 'been', 'party', 't__yard')).toBe(false);
  }, 30000);
});

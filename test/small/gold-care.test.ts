import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { PlayerView } from '../../src/presentation/player-view';
import type { CreatureStore } from '../../src/creature-store';
import { RunnerOffer } from '../../src/cli/runner-offer';

// The aim's gold with one of the company down (OR-6020, OR-6001; the lead's ruling, 2 December). On s0 a boar put Thea
// down on the road to Skelder Moor: no way on is led while someone lies senseless, a rest might kill her, nothing
// tended her ("Tend Wenna" was offered, for the one standing), and the frontier said nothing here bore on the aim, its
// way known. Now the care is the aim's interim step (AimCare): her wounds bound (care.kyr's bind_wounds, under
// "Tend …"); bound, a rest, which she comes round at; else the way to a bed; and with none, the care said.
const healer = `Person ruth "Ruth Coll" at green {
    Role "herbwife". Ancestry human. Peaceable. Pronouns she. Offers healing "stitching and a poultice" for 2 coin.
  }`;
const wood = (town: boolean, herbwife = false) => `
  ${town ? 'Place town "Hythe" is settlement.\n  Place green "the green" is room within town outdoors.' : ''}
  ${herbwife ? healer : ''}
  Initially Set quantity(party, gold) to 10.
  Place wood "the wood" is room outdoors.
  Place far "the far end of the path" is room outdoors.
  ${town ? 'Passage home_road "the road to the green" is road between green and wood taking 10 minutes.' : ''}
  Passage on_path "the path on" is path between wood and far taking 10 minutes.
  Company party "You" of 2 at wood.
  Initially Set quantity(party, rations) to 4.
  Objective onward when not been(party, far) toward far "Go on to the far end of the path.".`;
const party = [{ name: 'Wenna', raceId: 'human' as const, classId: 'warrior' as const },
  { name: 'Thea', raceId: 'human' as const, classId: 'warrior' as const }];
// Thea down after a fight, the aim followed.
const down = async (o: { town?: boolean; herbwife?: boolean; seed?: string; dead?: true } = {}): Promise<Tiny> => {
  const t = await Tiny.start(wood(o.town ?? true, o.herbwife), { party, horizon: ['care', 'needs', 'services', 'belongings'], ...o.seed ? { seed: o.seed } : {} });
  const store = (t.campaign as unknown as { creatures: CreatureStore }).creatures;
  const lease = store.acquire([...t.campaign.readout.partyIds]);
  const { state } = lease.creatures[1]!;
  state.hp = 0;
  if (o.dead) { state.conditions.push({ id: 'slain', remaining: 1, clock: 'until-removed' }); }
  try { lease.commit(lease.creatures); } finally { lease.release(); }
  t.campaign.refreshProjection();
  return t.follow('onward');
};
const gold = (t: Tiny) => t.gold.map(a => a.label);
const row = (t: Tiny, words: RegExp) => PlayerView.choices(t.campaign).find(r => words.test(r.choice.name));
const thea = (t: Tiny) => t.campaign.readout.creatures.find(c => c.name === 'Thea')!.state;

describe('the gold with one of the company down', () => {
  it('offers to tend whoever is down, beside whoever is hurt, and leads with it', async () => {
    const t = await down();
    expect(t.screen.party.find(m => m.name === 'Thea')?.hp).toBe(0);
    expect(row(t, /^Bind Thea's wounds/)).toBeDefined();
    expect(gold(t)).toEqual(['Bind Thea\'s wounds']);
    expect(t.glance.continuance).toMatchObject({ kind: 'gilded', said: 'Thea is down: the wounds bound before anything else.' });
  });
  it('leads to a rest once the wounds are bound, where she comes round whatever the roll', async () => {
    // Every seed's shock is unrolled once the wounds are bound: one that would have killed her proves it.
    for (const seed of ['shock0', 'shock1', 'shock2', 'shock3']) {
      const t = await down({ seed });
      t.campaign.forced = 'pass';
      await t.play(t.gold[0]!.label);
      t.campaign.forced = undefined;
      t.look();
      expect(gold(t)).toEqual([expect.stringMatching(/^(Rest|Make camp)/)]);
      await t.play(t.gold[0]!.label);
      expect(thea(t).hp).toBeGreaterThan(0);
      expect(thea(t).conditions.map(c => c.id)).not.toContain('slain');
      // Up, the binding is forgotten: a second fall is bound afresh.
      expect(t.world.related('woundsBound')).toEqual([]);
    }
  });
  it('leads to a bed where the binding did not come off, and never to a rest that might kill her', async () => {
    const t = await down();
    t.campaign.forced = 'fail';
    await t.play(t.gold[0]!.label);
    t.campaign.forced = undefined;
    t.look();
    // An hour beside her would do it too, and is offered without the gold: the healer's road is open.
    expect(row(t, /^Sit by Thea until/)).toBeDefined();
    expect(gold(t)).toEqual(['To the green']);
    expect(t.glance.continuance).toMatchObject({ kind: 'gilded',
      said: 'Thea is down, and nothing here mends them: carried to a healer, first.' });
  });
  // With two of four down, a room "beyond you" was lit in gold beside the way up to a healer, for being the aim's way
  // on, and the page said nothing of why (impatient-presser-v3-10, P107; OR-13093).
  it('leaves the aim\'s way on no gold beside it, and says what the gold is for', async () => {
    const t = await down();
    expect(t.glance.following).toBeUndefined();
    expect(t.glance.need).toContain('Thea is down: the wounds bound before anything else.');
    const well = await Tiny.start(wood(true), { party, horizon: ['care', 'needs', 'services', 'belongings'], follow: 'onward' });
    expect(well.glance.following).toEqual([expect.stringMatching(/far/)]);
  });
  it('leads to a healer there, whose dressing binds the wounds, so that she comes round', async () => {
    const t = await down({ herbwife: true, seed: 'shock0' });
    t.campaign.forced = 'fail';
    await t.play(t.gold[0]!.label);
    t.campaign.forced = undefined;
    t.look();
    expect(gold(t)).toEqual(['To the green']);
    await t.play('To the green');
    // The dressing itself, at its price, done as it is pressed (OR-13283).
    expect(gold(t)).toEqual(['Ask Ruth Coll for stitching and a poultice, 2 coin']);
    await t.perform(t.gold[0]!.command!);
    expect(thea(t).hp).toBeGreaterThan(0);
  });
  it('says the care, never that nothing bears on the aim, where no bed is known', async () => {
    const t = await down({ town: false });
    t.campaign.forced = 'fail';
    await t.play(t.gold[0]!.label);
    t.campaign.forced = undefined;
    t.look();
    expect(t.glance.continuance).toMatchObject({ kind: 'gilded',
      said: 'Thea is down, and no healer is in reach: an hour beside them, and the bleeding stops.' });
    expect(t.gold.map(a => a.command)).toEqual([expect.stringMatching(/^bind_again/)]);
    // An hour, whatever a check would have said, and then a rest that she wakes from (OR-14239).
    const before = t.campaign.elapsed;
    await t.play(t.gold[0]!.label);
    expect(t.campaign.elapsed - before).toBe(6);
    expect(t.world.related('woundsBound')).toHaveLength(1);
    expect(gold(t)).toEqual([expect.stringMatching(/^(Rest|Make camp)/)]);
  });
  // The thief of s0, Hob dead of his bite at the shrine: "Hob is down, and Samwise here can tend them", nine dressings
  // bought for him, and then out by every way and back to the healer, two hundred moves and no adventure entered.
  it('leads the aim on past one who is dead, whom no dressing and no bed brings round', async () => {
    const t = await down({ herbwife: true, dead: true });
    expect(t.screen.party.find(m => m.name === 'Thea')?.fallen).toMatch(/^Dead/);
    expect(gold(t)).toEqual(['To the far end of the path']);
    expect(t.glance.continuance?.said ?? '').not.toMatch(/Thea/);
  });
});

// With no aim followed, the care is gold all the same (the lead's ruling, 2 December: the gold never lies with one of
// the company down); and where its step is the way out of a site, it is among the four, not last of the rest (Leaving:
// out of the barrow with Wenna down, the way up had never been offered the gold-follower).
const mound = `
  Place town "Hythe" is settlement. Place green "the green" is room within town outdoors.
  Place moor "the moor" is wilderness. Place heath "the heath" is room within moor outdoors.
  Place mound "the mound" is site within moor. Place hall "the long hall" is room within mound.
  Place crypt "the crypt" is room within mound.
  Passage home_road "the road to the green" is road between green and heath taking 10 minutes.
  Passage mound_door "the mound's door" is path between heath and hall taking 5 minutes.
  Passage crypt_way "the crypt way" is path between hall and crypt.
  Company party "You" of 2 at hall.
  Initially Set quantity(party, rations) to 0.`;
describe('one of the company down, with no aim followed', () => {
  it('leads the care, and its way out of the site is among the four', async () => {
    const t = await Tiny.start(mound, { party, horizon: ['care', 'needs', 'services', 'belongings'], seed: 'shock0' });
    const store = (t.campaign as unknown as { creatures: CreatureStore }).creatures;
    const lease = store.acquire([...t.campaign.readout.partyIds]);
    try { lease.creatures[1]!.state.hp = 0; lease.commit(lease.creatures); } finally { lease.release(); }
    t.campaign.refreshProjection();
    t.look();
    expect(gold(t)).toEqual(['Bind Thea\'s wounds']);
    t.campaign.forced = 'fail';
    await t.play(t.gold[0]!.label);
    t.campaign.forced = undefined;
    t.look();
    const out = t.gold[0]!;
    expect(out.label).toMatch(/heath/);
    const four = RunnerOffer.of(t.screen, t.glance, new Map()).offer.primary.map(o => o.id);
    expect(four).toContain(out.choice);
  });
});

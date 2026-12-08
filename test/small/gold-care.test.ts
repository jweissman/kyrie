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
  ${town ? 'Place town "Hythe" is settlement.\n  Place green "the green" is room within town at 0, 0 outdoors.' : ''}
  ${herbwife ? healer : ''}
  Initially Set quantity(party, gold) to 10.
  Place wood "the wood" is room at 1, 0 outdoors.
  Place far "the far end of the path" is room at 2, 0 outdoors.
  ${town ? 'Passage home_road "the road to the green" is road between green and wood taking 10 minutes.' : ''}
  Passage on_path "the path on" is path between wood and far taking 10 minutes.
  Company party "You" of 2 at wood.
  Initially Set quantity(party, rations) to 4.
  Objective onward when not been(party, far) toward far "Go on to the far end of the path.".`;
const party = [{ name: 'Wenna', raceId: 'human' as const, classId: 'warrior' as const },
  { name: 'Thea', raceId: 'human' as const, classId: 'warrior' as const }];
// Thea down after a fight, the aim followed.
const down = async (o: { town?: boolean; herbwife?: boolean; seed?: string } = {}): Promise<Tiny> => {
  const t = await Tiny.start(wood(o.town ?? true, o.herbwife), { party, horizon: ['care', 'needs', 'services', 'belongings'], ...o.seed ? { seed: o.seed } : {} });
  const store = (t.campaign as unknown as { creatures: CreatureStore }).creatures;
  const lease = store.acquire([...t.campaign.readout.partyIds]);
  try { lease.creatures[1]!.state.hp = 0; lease.commit(lease.creatures); } finally { lease.release(); }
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
    expect(gold(t)).toEqual(['Tend Thea: bind the wounds']);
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
  // Where the binding did not come off and no healer the purse holds is known, the care says so plainly and the gold
  // rests (OR-8071; the lead, 9 December): walked to a town that had nothing for her, the aim's gold had led out again,
  // and the care back, round and round. Never to a rest that might kill her.
  it('says no healer it can pay is known where the binding did not come off, and the gold rests', async () => {
    const t = await down();
    t.campaign.forced = 'fail';
    await t.play(t.gold[0]!.label);
    t.campaign.forced = undefined;
    t.look();
    expect(row(t, /Thea/)?.choice.name ?? '').not.toMatch(/Bind/);
    expect(gold(t)).toEqual([]);
    expect(t.glance.continuance).toEqual({ kind: 'frontier', need: true,
      said: 'Thea is down, and no healer you can pay is known.' });
  });
  it('leads to a healer there, whose dressing binds the wounds, so that she comes round', async () => {
    const t = await down({ herbwife: true, seed: 'shock0' });
    t.campaign.forced = 'fail';
    await t.play(t.gold[0]!.label);
    t.campaign.forced = undefined;
    t.look();
    expect(gold(t)).toEqual(['To the green']);
    await t.play('To the green');
    expect(gold(t)).toEqual(['Talk to Ruth Coll']);
    expect(t.gold[0]!.for).toMatch(/^take_healing\(/);
    // Led within the talk for the dressing (its `for`), as for one hurt.
    await t.play('Talk to Ruth Coll', 'Ask for stitching and a poultice');
    expect(thea(t).hp).toBeGreaterThan(0);
  });
  // The hole on s0 (8 December): the drummer senseless, his binding not come off, the care led to a healer's place,
  // and there said no bed nor healer was known beside its keeper's pallet; the aim's gold led away, and the care back:
  // four times round. Led only to help the purse holds, and kept to it there; a bed is never the care of unbound
  // wounds (a night's sleep could kill them).
  const keeper = (fee: number) => wood(true).replace('Place wood', `Person keeper "Branwen" at green {
    Profession priest. Peaceable. Pronouns she. Offers lodging "a pallet by the fire" for 1 coin.
    Offers healing "a dressing" for ${fee} coin. }
  Place wood`);
  const failed = async (fee: number): Promise<Tiny> => {
    const t = await Tiny.start(keeper(fee), { party, horizon: ['care', 'needs', 'services', 'belongings'], seed: 'shock0' });
    const store = (t.campaign as unknown as { creatures: CreatureStore }).creatures;
    const lease = store.acquire([...t.campaign.readout.partyIds]);
    try { lease.creatures[1]!.state.hp = 0; lease.commit(lease.creatures); } finally { lease.release(); }
    t.campaign.refreshProjection();
    await t.follow('onward');
    t.campaign.forced = 'fail';
    await t.play(t.gold[0]!.label);
    t.campaign.forced = undefined;
    t.look();
    return t;
  };
  it('leads one down to the healer the purse holds, and there to the healer, never back to the aim first', async () => {
    const t = await failed(2);
    expect(gold(t)).toEqual(['To the green']);
    await t.play('To the green');
    // Here, the talk with her is the care, gold, where the green had said no bed nor healer was known and the aim led
    // back to the wood; and it stays so until Thea is up.
    expect(gold(t)).toEqual(['Talk to Branwen']);
    expect(t.glance.continuance).toMatchObject({ kind: 'gilded' });
    await t.play('Talk to Branwen', 'Ask for a dressing');
    expect(thea(t).hp).toBeGreaterThan(0);
  });
  // A healer known, but dearer than the purse: the same, never the walk to her door and back (OR-8071).
  it('rests the gold where the only healer known is dearer than the purse holds', async () => {
    const t = await failed(50);
    expect(gold(t)).toEqual([]);
    expect(t.glance.continuance).toEqual({ kind: 'frontier', need: true,
      said: 'Thea is down, and no healer you can pay is known.' });
  });
  it('says the care, never that nothing bears on the aim, where no bed is known', async () => {
    const t = await down({ town: false });
    t.campaign.forced = 'fail';
    await t.play(t.gold[0]!.label);
    t.campaign.forced = undefined;
    t.look();
    expect(gold(t)).toEqual([]);
    expect(t.glance.continuance).toEqual({ kind: 'frontier', need: true,
      said: 'Thea is down, and no healer you can pay is known.' });
  });
});

// With no aim followed, the care is gold all the same (the lead's ruling, 2 December: the gold never lies with one of
// the company down); and where its step is the way out of a site, it is among the four, not last of the rest (Leaving:
// out of the barrow with Wenna down, the way up had never been offered the gold-follower).
const mound = `
  Place town "Hythe" is settlement. Place green "the green" is room within town at 0, 0 outdoors.
  Place moor "the moor" is wilderness. Place heath "the heath" is room within moor at 1, 0 outdoors.
  Place mound "the mound" is site within moor. Place hall "the long hall" is room within mound at 2, 0.
  Place crypt "the crypt" is room within mound at 3, 0.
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
    expect(gold(t)).toEqual(['Tend Thea: bind the wounds']);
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

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { CombatProjection } from '../../src/combat-projection';
import { PlaySession } from '../../src/session/play-session';
import { Journey } from '../../src/session/journey';
import { Played } from '../support/played';
import { Tiny } from '../support/tiny';

// A thing is of the kind its state says it is (OR-10601), in the world and in the hands that hold it.
const start: typeof Tiny.start = (kyr, options = {}) =>
  Tiny.start(kyr, { horizon: ['probing', 'belongings', 'making'], ...options });
const yard = (body: string) => `
  Place yard "the yard" is room outdoors.
  Company party "You" of 1 at yard.
  ${body}
  Goal false.`;
const sword = yard(`
  Item blade "an old longsword" is longsword at yard {
    State dull "The old longsword's edge is gone to nicks.".
    State keen "The old longsword's edge is bright." is longsword/fine.
    State snapped "The old longsword is a hilt and a hand's breadth of steel." is broken_dagger.
    Change whet "Whet the old longsword at the stone" from dull to keen.
    Change blunt "Hack at the post with the old longsword" from keen to dull.
    Change snap "Lever up the flagstone with the old longsword" from keen to snapped.
  }`);
const id = 't__blade';
const armed = async () => {
  const t = await start(sword);
  for (const act of ['take_item(', 'equip_item(']) {
    await t.perform(t.journey.choices().find(c => c.command.startsWith(act) && c.command.includes(id))!.command);
  }
  return t;
};
const of = (t: { campaign: PlaySession['campaign'] }) => {
  const c = t.campaign.readout.creatures.find(x => x.state.inventory?.some(i => i.id === id))!;
  const item = c.state.inventory!.find(i => i.id === id)!;
  return { world: t.campaign.world.related('itemKind', id).map(r => r.args[1]), held: item.definition,
    worn: !!item.equipped, 
    toHit: CombatProjection.fighter(t.campaign.catalog, c, 'fighters').equipment.modifiers.toHit ?? 0 };
};

describe('What a thing is, by its state (OR-10601)', () => {
  it('recovers a wand from the floor after resuming without replenishing its charges', async () => {
    const t = await start(yard('Item rod "a copper wand" is wand_of_lightning at yard.'));
    const take = t.journey.choices().find(c => c.command.startsWith('take_item(') && c.command.includes('t__rod'))!.command;
    await t.perform(take);
    const store = t.campaign.creatureStore, owner = t.campaign.readout.creatures
      .find(c => c.state.inventory?.some(i => i.id === 't__rod'))!.id;
    const lease = store.acquire([owner]);
    try {
      lease.creatures[0]!.state.inventory!.find(i => i.id === 't__rod')!.charges = 3;
      lease.commit(lease.creatures);
    } finally { lease.release(); }
    await t.perform('put_item(t__rod)');
    const back = PlaySession.resume(structuredClone(t.session.checkpoint()));
    await Played.leg(back, take);
    const held = back.campaign.creatureStore.get(owner).state.inventory!;
    expect(held.find(i => i.id === 't__rod')!.charges).toBe(3);
    expect(back.campaign.creatureStore.loose.size).toBe(0);
    expect(t.campaign.creatureStore.loose.get('t__rod')!.item.charges).toBe(3);
  });
  it('strikes as the keener kind once whetted, and as it did once dulled', async () => {
    const t = await armed(), before = of(t);
    expect(before).toMatchObject({ world: ['longsword'], held: 'longsword', worn: true });
    await t.play('Whet the old longsword at the stone');
    expect(of(t)).toEqual({ world: ['longsword/fine'], held: 'longsword/fine', worn: true, toHit: before.toHit + 1 });
    await t.play('Hack at the post with the old longsword');
    expect(of(t)).toEqual(before);
  });
  it('is no longer worn once it is a kind that is not', async () => {
    const t = await armed();
    await t.play('Whet the old longsword at the stone', 'Lever up the flagstone with the old longsword');
    expect(of(t)).toMatchObject({ world: ['broken_dagger'], held: 'broken_dagger', worn: false });
    expect(t.world.related('wearing', id)).toEqual([]);
  });
  it('is kept in a save, and as it was in one kept before', async () => {
    const t = await armed(), before = structuredClone(t.session.checkpoint());
    await t.play('Whet the old longsword at the stone');
    const after = structuredClone(t.session.checkpoint());
    expect(of(PlaySession.resume(after)).held).toBe('longsword/fine');
    const back = PlaySession.resume(before);
    expect(of(back)).toMatchObject({ world: ['longsword'], held: 'longsword', worn: true });
    // Played again from there, it comes to the same.
    await Journey.of(back, true).play('Whet the old longsword at the stone');
    expect(of(back)).toEqual(of(t));
  });
  it('is undone with the act that changed it', async () => {
    const t = await armed(), before = of(t), c = t.campaign, mark = c.mark();
    await t.play('Whet the old longsword at the stone');
    c.undo(mark);
    expect(of(t)).toEqual(before);
  });
  it('changes where it lies, before anyone takes it up', async () => {
    const t = await start(sword);
    await t.play('Whet the old longsword at the stone');
    expect(t.world.test(ModuleWriter.call('itemKind', id, 'longsword/fine'))).toBe(true);
    await t.perform(t.journey.choices().find(c => c.command.startsWith('take_item(') && c.command.includes(id))!.command);
    expect(of(t).held).toBe('longsword/fine');
  });
  it('makes the den\'s snapped dagger a dagger, for a coin, at a smith\'s and nowhere else', async () => {
    const den = readFileSync('data/situations/den/extras.kyr', 'utf8');
    const words = den.slice(den.indexOf('  Item find_broken_dagger'), den.indexOf('  Item find_cloth_pouch'));
    const t = await start(`
      Place road "the road" is room outdoors.
      Place smithy "the smithy" is room indoors.
      Passage door "the smithy door" is door between road and smithy.
      Company party "You" of 1 at road. Initially Set quantity(party, gold) to 5.
      Person smith "Aud" at smithy { Role "a smith". Ancestry human. Peaceable. Pronouns she. }
      Initially Assert dealsIn(smith, trade_arms).
      ${words.replace(' at gone ', ' at road ')}
      Goal false.`, { horizon: ['probing', 'belongings', 'making', 'services'] });
    const dagger = 't__find_broken_dagger', mend = 'Have the gnawed dagger set in a new hilt, for a coin';
    const offered = () => t.journey.choices().some(c => c.label.includes(mend));
    await t.perform(t.journey.choices().find(c => c.command.startsWith('take_item(') && c.command.includes(dagger))!.command);
    expect(offered()).toBe(false);
    t.journey.put('party', 'smithy');
    await t.play('Wait an hour');
    expect(offered()).toBe(true);
    await t.play(mend);
    expect(t.world.related('itemKind', dagger).map(r => r.args[1])).toEqual(['dagger']);
    expect(t.world.number(ModuleWriter.call('quantity', 'party', 'gold'))).toBe(4);
    expect(t.journey.choices().some(c => c.command.startsWith('equip_item(') && c.command.includes(dagger))).toBe(true);
    expect(offered()).toBe(false);
  });
  it('refuses a kind there is none of, and a kind for what is no item', () => {
    expect(start(yard('Item cup "a cup" is lantern at yard { State full "Full." is grail_of_nowhere. }')))
      .rejects.toThrow('cup.full names a kind missing from the item catalog');
    expect(start(yard('Thing well "the well" at yard { State full "Full." is lantern. }')))
      .rejects.toThrow('well.full names a kind of thing, which only an Item is of');
  });
});

import { describe, expect, it } from 'bun:test';
import { QuantityCaution } from '../scripts/quantity/caution';
import { QuantityCrypt, type Clearer } from '../scripts/quantity/crypt';
import { QuantityStaging, type Stager } from '../scripts/quantity/staging';
import { Tiny } from './support/tiny';

// What the careful player of the five expeditions (scripts/quantity) does under the ground, as a player who reads the
// page would: what it buys to go down with, where it goes first, and what it sees by.
const party = [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }];
const church = `Module region "The church" {
  Place s1_shrine "the church" is room. Company party "You" of 1 at s1_shrine.
  Place s1_crypt "the crypt" is room. Passage s1_stair "the steps" is stair between s1_shrine and s1_crypt.
  Place s1_crypt_vault "the vault" is room. Passage s1_slab "the slab" is path between s1_crypt and s1_crypt_vault.
  Kind s1_cross "a silver cross" is treasure worth 60. Item s1_silver "a silver cross" is s1_cross at s1_crypt_vault.
  Entity s1_crypt_told: fact "Whoever clears the crypt may keep what is in it.". Initially Assert established(s1_crypt_told).
  Rule told when quantity(party, gold) >= 1000 once says "'Keep what is in the crypt.'" teaches s1_crypt_told { }
}`;
const adit = `Module region "The adit" {
  Place adit "the old adit" is room underground. Initially Assert unlit(adit). Company party "You" of 1 at adit.
  Person bask "Bask" at adit { Role "a corn-factor". Ancestry human. Peaceable. }
  Topic pay with bask "Ask Bask for the lantern" when true once {
    Says "'Here.'". On discuss { Give lantern to actor. Give lamp_oil to actor. }
  }
}`;
const shop = `Module region "The house" {
  Place s1_taproom "the taproom" is room. Company party "You" of 1 at s1_taproom. Measure s1_deepest(group).
  Person s1_traveller "Laban" at s1_taproom { Role "a traveller". Peaceable. }
  Person s1_merchant "Bram" at s1_taproom { Role "a trader". Peaceable. Sells bandages for 1 coin from 8. }
  Initially Set hire(s1_traveller) to 6. Initially Assert willing(s1_traveller, party).
}`;
describe('the careful player under the ground', () => {
  // It bought the shelf bare of bandages, as of torches, where a hand taken on was the one to carry them.
  it('has bandages bought for two hurts, in whosever pack they are put, and no more (OR-12264)', async () => {
    const t = await Tiny.start(shop, { horizon: ['services', 'people'], party });
    t.journey.coin(106);
    await t.perform('recruit(region__s1_traveller)');
    // As where whoever leads is laden: whatever is bought is put in the traveller's pack.
    const theirs = 'region__member_s1_traveller_person';
    const player: Stager = { walk: () => Promise.resolve(),
      act: async (_, id) => { await t.perform(id!); return true; },
      ids: () => t.journey.choices().map(c => c.command.replace(/^(buy_item\([^,]+),.*/, `$1,${theirs})`)) };
    await QuantityStaging.buy(t.session, player);
    const w = t.campaign.world;
    expect(w.related('ownedItem').filter(x => w.one('itemKind', x.args[0]!) === 'bandages').map(x => x.args[1]))
      .toEqual([theirs, theirs]);
  });
  it('goes first into the crypt that the company was told of and has never seen, for what lies there (OR-12263)', async () => {
    const t = await Tiny.start(church, { horizon: ['services', 'people'], party });
    const ids = () => t.journey.choices().map(c => c.command), here = () => t.campaign.world.one('at', 'party')!;
    const act: Clearer['act'] = async (_, id) => { await t.perform(id!); return true; };
    const clearer: Clearer = { ids, act, here, standing: () => true, depth: () => 0,
      walk: async s => { await act(s, ids().find(id => id.startsWith('go(region__s1_stair'))); },
      gather: (_, rows, tried) => rows.find(id => id.startsWith('take_item(') && !tried.has(id)) };
    const cleared = async () => {
      await QuantityCrypt.clear(t.session, clearer);
      return [here(), t.campaign.world.test({ kind: 'call', name: 'carries', args: ['party', 'region__s1_silver'] })];
    };
    expect(await cleared()).toEqual(['region__s1_shrine', false]);
    t.journey.coin(1000);
    await t.perform('wait');
    expect(await cleared()).toEqual(['region__s1_crypt_vault', true]);
  });
  // With two torches and not the shelf, s0's company had none left in the antechamber on its fourth trip, and a lantern
  // and its oil in the pack: it went on in the dark, where the page's gold was to light it, and fell in the pit of
  // bones.
  it('sees by the lantern in its pack where no torch is left, and with nothing to light goes home (OR-12264)', async () => {
    const t = await Tiny.start(adit, { horizon: ['belongings'], party });
    const ids = () => t.journey.choices().map(c => c.command), light = () => QuantityCaution.light(t.session, ids());
    const sees = () => [light()?.split('(')[0], QuantityCaution.blind(t.session, ids())];
    expect(sees()).toEqual(['light_item', false]);
    // What it set out with is lit and burnt out, one after another.
    for (let n = 0; n < 60 && !QuantityCaution.blind(t.session, ids()); n++) { await t.perform(light() ?? 'wait'); }
    expect(sees()).toEqual([undefined, true]);
    await t.play('^Ask Bask for the lantern');
    expect(sees()).toEqual(['light_lamp', false]);
    await t.perform(light()!);
    expect(sees()).toEqual([undefined, false]);
  });
});

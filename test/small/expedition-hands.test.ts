import { beforeAll, describe, expect, it } from 'bun:test';
import { QuantityCaution } from '../../scripts/quantity/caution';
import { QuantityCrypt, type Clearer } from '../../scripts/quantity/crypt';
import { QuantityHands } from '../../scripts/quantity/hands';
import { QuantityStaging, type Stager } from '../../scripts/quantity/staging';
import { Tiny } from '../support/tiny';

// What the careful player of the five expeditions (scripts/quantity) makes ready for a second trip, as a player who
// reads the page would: whom it takes on, what it buys, and where it goes first. Its house, its shop and its church are
// one room here, with a crypt under it.
const wenna = { name: 'Wenna', raceId: 'human', classId: 'warrior' };
const village = `Module region "The house" {
  Place s1_taproom "the taproom" is room. Place s1_green "the green" is room outdoors. Company party "You" of 1 at s1_taproom.
  Passage s1_door "the door" is door between s1_taproom and s1_green. Measure s1_deepest(group).
  Person s1_veteran "Tolley" at s1_taproom { Role "an old hand". Peaceable. }
  Person s1_traveller "Laban" at s1_taproom { Role "a traveller". Peaceable. }
  Person s1_away "Lambert" at s1_green { Role "a traveller". Peaceable. }
  Person s1_guard "Juliana" at s1_taproom { Role "a guard". Ancestry human. Calling warrior. Level 3. Peaceable. }
  Person s1_boy "Rolf" at s1_taproom { Role "a boy". Ancestry human. Calling mage. Level 1. Peaceable. }
  Person s1_merchant "Bram" at s1_taproom { Role "a trader". Peaceable. Sells bandages for 1 coin from 8. }
  Initially Set hire(s1_veteran) to 300. Initially Set hire(s1_traveller) to 6. Initially Set hire(s1_away) to 1.
  Initially Assert willing(s1_veteran, party). Initially Assert willing(s1_away, party).
  Initially Assert willing(s1_guard, party). Initially Assert willing(s1_boy, party).
  Topic s1_traveller_brings with s1_traveller "Ask {s1_traveller} whether they would come along" when true once {
    Says "'Six coin, and my board.'".
    On discuss { Assert willing(s1_traveller, actor). }
  }
  Place s1_crypt "the crypt" is room. Passage s1_stair "the steps" is stair between s1_taproom and s1_crypt.
  Place s1_crypt_vault "the vault" is room. Passage s1_slab "the slab" is path between s1_crypt and s1_crypt_vault.
  Kind s1_cross "a silver cross" is treasure worth 60. Item s1_silver "a silver cross" is s1_cross at s1_crypt_vault.
  Entity s1_crypt_told: fact "Whoever clears the crypt may keep what is in it.". Initially Assert established(s1_crypt_told).
  Rule told when quantity(party, gold) >= 1000 once says "'Keep what is in the crypt.'" teaches s1_crypt_told { }
}`;
class Ready {
  private constructor(readonly t: Tiny) {}
  static async start(text: string, horizon: string[]): Promise<Ready> {
    return new Ready(await Tiny.start(text, { horizon, party: [wenna] }));
  }
  readonly player: Stager = { ids: () => this.t.journey.choices().map(c => c.command), walk: () => Promise.resolve(),
    act: async (_, id) => { await this.t.perform(id!); return true; } };
  get world() { return this.t.campaign.world; }
  get gold(): number { return this.t.journey.measure('quantity', 'party', 'gold'); }
  get with(): string[] {
    return this.world.related('travelsWith').filter(r => r.args[1] === 'party').map(r => r.args[0]!.replace('region__s1_', '')).sort();
  }
  // Made ready with so much coin after trips that ended so: asked for a hand twice, as before each of two trips.
  async after(purse: number, ...trips: [avoided: number, turned: string][]) {
    this.t.journey.coin(purse);
    for (const [avoided, turned] of trips) { QuantityHands.came(this.t.session, { approach: { avoided, turned } }); }
    for (let i = 0; i < 2; i++) { await QuantityHands.take(this.t.session, this.player); }
    return { gold: this.gold, with: this.with };
  }
}
// A house whose Company stands its hand free to whoever asks after the one of theirs who is not up, and a wolf that
// sends the company back (once it has a thousand coin, so that one house shows both).
const company = (wolves: number) => `Module region "The house" {
  Place s1_taproom "the taproom" is room. Place s1_den "the den" is room.
  Passage s1_way "the way" is passage between s1_taproom and s1_den. Company party "You" of 1 at s1_taproom.
  Person s1_wolf "the wolf" at s1_den { Role "a wolf". Species dog. Numbers ${wolves}. Level 1. Temperament territorial. }
  Person s1_keeper "Imogen" at s1_taproom { Role "a keeper". Peaceable. }
  Person s1_cohand "Juliana" at s1_taproom { Role "a tally-hand". Peaceable. }
  Relation s1_stood(group). Initially Set hire(s1_cohand) to 2000.
  Rule sent when quantity(party, gold) >= 1000 once { Assert sentHome(party, s1_wolf). }
  Topic s1_stands with s1_keeper "Ask {s1_keeper} after Swein" when true once {
    Says "'Juliana would go.'".
    On discuss { Assert s1_stood(actor). }
  }
  Action s1_take_hand(actor: group, site: place) "Ask {s1_cohand} to go down with you, on the Company" {
    Requires able(actor) and company(actor) and at(actor, site) and at(s1_cohand, site) and s1_stood(actor).
    On success { Retract at(s1_cohand, site). Assert travelsWith(s1_cohand, actor). }
  }
}`;
describe('the hand that the Company stands free (OR-13005)', () => {
  // Before the wolf has sent the company back, and after.
  const joined = async (wolves: number) => {
    const r = await Ready.start(company(wolves), ['services', 'bonds', 'conflict', 'inhabitants']), out: string[][] = [];
    for (const coin of [5, 1000]) {
      r.t.journey.coin(coin);
      await r.t.perform('wait');
      await QuantityHands.take(r.t.session, r.player);
      out.push(r.with);
    }
    return out;
  };
  it('is asked for by a company sent back by a band that it still would not fight, and not before', async () => {
    expect(await joined(5)).toEqual([[], ['cohand']]);
  });
  it('is left where the company would fight them now', async () => {
    expect(await joined(1)).toEqual([[], []]);
  });
});
// The reference lives s9 and s10 had gone down three times running past a band they would not fight, and come home
// poorer, with a traveller at the house's fire asking six coin (OR-10543).
describe('a hand for hire, taken by the careful player', () => {
  let r: Ready;
  beforeAll(async () => { r = await Ready.start(village, ['services', 'people']); });
  it('is left where the company has a fight it would take, or not the price', async () => {
    expect(await r.after(65, [1, 'nothing on'], [2, 'steps'])).toEqual({ gold: 65, with: [] });
    expect(await r.after(65, [0, 'nothing on'])).toEqual({ gold: 65, with: [] });
    expect(await r.after(5, [1, 'beyond'])).toEqual({ gold: 5, with: [] });
  });
  it('is asked and taken on at a price the purse holds, once the last trip ended at a fight refused', async () => {
    // The Company's old hand is not one of them, whatever the purse: she is saved for (enlist, in staging.ts).
    expect(await r.after(400, [1, 'nothing on'])).toEqual({ gold: 394, with: ['traveller'] });
  });
  // Three things more that a player who reads the page would not do, and the careful one did (29 December): it bought
  // the shelf bare of torches or bandages where a hand taken on was the one to carry them; it stood before the old hand
  // with her price in its purse and three cheap hands beside it, and went down without her; and it never looked under
  // a church it was told of.
  it('has bandages bought for two hurts, in whosever pack they are put, and no more (OR-12264)', async () => {
    // As where whoever leads is laden: whatever is bought is put in the traveller's pack.
    const theirs = 'region__member_s1_traveller_person';
    const ids = () => r.player.ids(r.t.session).map(id => id.replace(/^(buy_item\([^,]+),.*/, `$1,${theirs})`));
    r.t.journey.coin(100);
    await QuantityStaging.buy(r.t.session, { ...r.player, ids });
    expect(r.world.related('ownedItem').filter(x => r.world.one('itemKind', x.args[0]!) === 'bandages').map(x => x.args[1]))
      .toEqual([theirs, theirs]);
  });
  it('is asked to stay, the least able of them, for the old hand to come once there is her price (OR-12262)', async () => {
    for (const hand of ['guard', 'boy']) { await r.t.perform(`recruit(region__s1_${hand})`); }
    const enlisted = async (purse: number) => {
      r.t.journey.coin(purse);
      await QuantityStaging.enlist(r.t.session, r.player);
      return [r.gold, ...r.with];
    };
    expect(await enlisted(299)).toEqual([299, 'boy', 'guard', 'traveller']);
    expect(await enlisted(300)).toEqual([0, 'guard', 'traveller', 'veteran']);
  });
  it('goes first into the crypt that the company was told of and has never seen, for what lies there (OR-12263)', async () => {
    const here = () => r.world.one('at', 'party')!, { ids, act } = r.player;
    const clearer: Clearer = { ...r.player, here, standing: () => true, depth: () => 0,
      walk: async s => { await act(s, ids(s).find(id => id.startsWith('go(region__s1_stair'))); },
      gather: (_, rows, tried) => rows.find(id => id.startsWith('take_item(') && !tried.has(id)) };
    const cleared = async () => {
      await QuantityCrypt.clear(r.t.session, clearer);
      return [here(), r.world.test({ kind: 'call', name: 'carries', args: ['party', 'region__s1_silver'] })];
    };
    expect(await cleared()).toEqual(['region__s1_taproom', false]);
    r.t.journey.coin(1000);
    await r.t.perform('wait');
    expect(await cleared()).toEqual(['region__s1_crypt_vault', true]);
  });
});
// With two torches and not the shelf, s0's company had none left in the antechamber on its fourth trip, and a lantern
// and its oil in the pack: it went on in the dark, where the page's gold was to light it, and fell in the pit of bones.
describe('what the careful player sees by', () => {
  it('is the lantern in the pack where no torch is left, and with nothing to light it goes home', async () => {
    const r = await Ready.start(`Module region "The adit" {
      Place adit "the old adit" is room underground. Initially Assert unlit(adit). Company party "You" of 1 at adit.
      Person bask "Bask" at adit { Role "a corn-factor". Ancestry human. Peaceable. }
      Topic pay with bask "Ask Bask for the lantern" when true once {
        Says "'Here.'". On discuss { Give lantern to actor. Give lamp_oil to actor. }
      }
    }`, ['belongings']);
    const s = r.t.session, light = () => QuantityCaution.light(s, r.player.ids(s));
    const sees = () => [light()?.split('(')[0], QuantityCaution.blind(s, r.player.ids(s))];
    expect(sees()).toEqual(['light_item', false]);
    // What it set out with is lit and burnt out, one after another.
    for (let n = 0; n < 60 && !QuantityCaution.blind(s, r.player.ids(s)); n++) { await r.t.perform(light() ?? 'wait'); }
    expect(sees()).toEqual([undefined, true]);
    await r.t.play('^Ask Bask for the lantern');
    expect(sees()).toEqual(['light_lamp', false]);
    await r.t.perform(light()!);
    expect(sees()).toEqual([undefined, false]);
  });
});

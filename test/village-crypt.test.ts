import { describe, expect, it } from 'bun:test';
import { Glance } from '../src/presentation/glance';
import { HeldActs } from '../src/presentation/held-acts';
import { KnownWays } from '../src/presentation/known-ways';
import { Presence } from '../src/presentation/presence';
import { Stakes } from '../src/process';
import { Village } from '../src/world/village';
import { WorldAssembler } from '../src/world/world-assembler';
import { LoopCensus } from '../scripts/census/loop';
import { Milestones } from './support/milestones';
import { TinyCrypt } from './support/tiny-crypt';
import type { Tiny } from './support/tiny';

// Under the village's church is the first way down (DR-510, OR-13290): one foe near the stair, one prize past it, and
// silver too heavy to carry all of, each drawn from a table of data/generation/town/village.kyrt.
describe('the crypt under the village\'s church', () => {
  it('has another foe, another prize and other silver in each of the four countries the site hands out', () => {
    const drawn = LoopCensus.site.map(seed => Village.crypted(WorldAssembler.region(seed, [0, 0])));
    for (const group of ['foe', 'prize', 'silver']) {
      const options = drawn.map(sections => sections.find(x => x.group === group)!.option);
      expect([group, new Set(options).size]).toEqual([group, options.length]);
    }
  });
  // A thief and a mage, the weakest alone of the four basic callings.
  for (const foe of TinyCrypt.options('foe')) {
    it(`has a foe that anyone can beat alone more often than not, and two can nearly always: the ${foe}`, async () => {
      const t = await TinyCrypt.start({ foe }, ['thief', 'mage']), { alone, together } = TinyCrypt.odds(t, 60);
      expect([Math.min(...alone) > 0.6, together > 0.9]).toEqual([true, true]);
      // And one with something in it to lose or to win: two of the four, before any reckoning (DR-547, OR-13520).
      expect(Stakes.of(t.campaign, TinyCrypt.foe, 1).length).toBeGreaterThanOrEqual(Stakes.least);
    });
  }
  const walk = async (t: Tiny, until: (t: Tiny) => boolean): Promise<string[]> => {
    const rows: string[] = [];
    for (let n = 0; n < 40 && !until(t); n++) {
      const act = t.glance.acts[0]!; rows.push(act.label); await t.perform(act.command!);
    }
    return rows;
  };
  it('is told of on the green, unasked, and is what the lit row leads to before the errand a life came on', async () => {
    const t = await TinyCrypt.start({ foe: 'rat' }, ['warrior'], TinyCrypt.errand);
    await t.play('To the green');
    expect(t.journey.holds('knows', 'party', 't__v_crypt_told')).toBe(true);
    const rows = await walk(t, x => x.where() === 't__v_crypt');
    expect(rows.slice(0, 2)).toEqual(['Set out to clear the crypt under the church of Ley', 'Down to the crypt']);
  });
  it('gives up its prize and more silver than one can carry well, and the gold goes up to whoever buys it', async () => {
    const t = await TinyCrypt.start({ foe: 'rat' }, ['warrior'], TinyCrypt.errand);
    const come = new Milestones(t.session);
    await t.play('To the green');
    await walk(t, x => x.where() === 't__v_shop');
    const has = ['prize', 'a', 'b', 'c', 'd'].filter(x => t.journey.holds('carries', 'party', `t__v_crypt_${x}`));
    // All of it, at one press: what lies in a pile is led as one act, its prize with the rest (PileLead, OR-13261).
    // Then, with more than can be carried, the way home is led before anything else (Laden.full).
    expect([t.where(), has]).toEqual(['t__v_shop', ['prize', 'a', 'b', 'c', 'd']]);
    expect(come.reached()).toEqual(['prize', 'full']);
    await t.perform(t.campaign.offered().find(o => o.schema === 'sell_finds')!.id);
    const ended = (t.campaign.history.at(-1)!.consequences ?? []).flatMap(c => c.kind === 'aim' ? [[c.aim, c.ended]] : []);
    expect(ended).toEqual([['t__v_crypt_sell', 'met']]);
  });
  // The way on past the vault waits for its silver, and is the aim again once the first of it is sold: it had been past
  // doing at the first, and followed by nobody after (OR-13478).
  it('goes on through the broken wall once the first of the silver is sold', async () => {
    const t = await TinyCrypt.start({ foe: 'rat' }, ['warrior'], TinyCrypt.errand);
    await t.play('To the green');
    await walk(t, x => x.where() === 't__v_crypt_vault');
    const followed = () => t.screen.aims?.find(a => a.followed)?.id;
    t.follow('v_crypt_on').look();
    await t.perform(t.campaign.offered().find(o => o.schema === 'take_pile')!.id);
    expect(followed()).toBe('t__v_crypt_sell');
    await walk(t, x => x.where() === 't__v_shop');
    await t.perform(t.campaign.offered().find(o => o.schema === 'sell_valuable' && o.id.includes('crypt_a'))!.id);
    expect(followed()).toBe('t__v_crypt_on');
  });
  // The way there is told with the place, under the ground as it is: a lost sister's life had been told in the church
  // that the vault she went to was still to be found.
  it('has the way to its vault known to whoever has been told of the founder', async () => {
    const heard = 'Initially Assert knows(party, v_crypt_founder). Initially Assert knows(party, v_crypt_way).';
    const t = await TinyCrypt.start({ foe: 'rat' }, ['warrior'], `${TinyCrypt.errand} ${heard}`);
    const way = KnownWays.way(t.campaign, 't__road', id => id === 't__v_crypt_vault');
    expect(way?.legs.map(leg => leg.to)).toEqual(
      ['t__v_green', 't__v_shrine', 't__v_crypt', 't__v_crypt_bones', 't__v_crypt_vault']);
  });
  // Two aims done in one place are one intention until one is taken up (OR-13284; the page's rows, test/village-pages):
  // on the green "Resolve to look for your sister", gone into the vault, stood over "To the church of Arawn", led for
  // the priest's word.
  it('is one place for the priest\'s word and an errand of one\'s own to the same vault', async () => {
    const t = await TinyCrypt.start({ foe: 'rat' }, ['warrior'], `Initially Assert knows(party, v_crypt_founder).
      Objective sister when not been(party, v_crypt_vault) toward v_crypt_vault "Look for your sister in the vault.".`);
    await t.play('To the green');
    expect([...HeldActs.own(t.screen, 't__sister').aims].sort()).toEqual(['t__sister', 't__v_crypt_go']);
  });
  // A slab with a beast on it is not slipped past, however quiet the company (fills): the gold had gone by the beast.
  it('has nobody past its foe to the vault but over it', async () => {
    const t = await TinyCrypt.start({ foe: 'rat' }, ['thief'], TinyCrypt.errand);
    await t.play('To the green'); await walk(t, x => x.where() === 't__v_crypt_bones');
    const to = () => t.campaign.offered().map(o => o.id).filter(id => id.includes('t__v_crypt_vault'));
    expect(to()).toEqual([]);
    await t.perform(`attack(${TinyCrypt.foe})`);
    expect(to()).toEqual(['go(party,t__v_crypt_slab,t__v_crypt_bones,t__v_crypt_vault)']);
  });
  // What was done down there is seen: the room reads otherwise once its beast is beaten, and otherwise again once
  // whoever keeps the church has heard (OR-13400: a second time down, the bone-house read as before the badger there
  // was killed).
  it('is another room once its beast is beaten, and another once the priest has heard and put it straight', async () => {
    const t = await TinyCrypt.start({ foe: 'rat' }, ['warrior'], TinyCrypt.errand);
    const down = 'go(t__v_crypt_stair,t__v_crypt)', bones = 'go(t__v_crypt_arch,t__v_crypt_bones)';
    const seen = () => (t.campaign.history.at(-1)!.perceptions ?? []).map(p => p.id)
      .filter(id => id.startsWith('t__v_crypt_bones_'));
    await t.play('To the green'); await walk(t, x => x.where() === 't__v_crypt_bones');
    expect(seen()).toEqual(['t__v_crypt_bones_scene']);
    await t.perform(`attack(${TinyCrypt.foe})`);
    expect(seen()).toEqual(['t__v_crypt_bones_scene', 't__v_crypt_bones_after']);
    await t.perform('go(t__v_crypt_arch,t__v_crypt)'); await t.perform('go(t__v_crypt_stair,t__v_shrine)');
    expect(t.journey.holds('knows', 'party', 't__v_crypt_quiet')).toBe(true);
    // What the priest says is still to be done is not in the book as done (OR-13473).
    expect(t.campaign.module.entities.find(e => e.id === 't__v_crypt_quiet')!.name)
      .toBe('The bone-house under the church of Ley is quiet again.');
    await t.perform(down); await t.perform(bones);
    expect(seen()).toEqual(['t__v_crypt_bones_straight']);
  });
  // Every room of it had been told in the same words with no light, ten times in one life of s0's wanderer (OR-13487).
  it('is told as dark once, with no light, and after that each of its rooms by what is felt there', async () => {
    const t = await TinyCrypt.start({ foe: 'rat' }, ['warrior'], TinyCrypt.errand);
    await t.play('To the green'); await t.perform('go(t__v_shrine_door,t__v_shrine)');
    const come = async (way: string, room: string) => {
      await t.perform(`go(t__v_crypt_${way},t__v_crypt${room})`);
      const [sight, ...heard] = t.leaf.situation!;
      expect([sight, heard]).toEqual([t.glance.sight!.text, room ? [] : ['From the bone-house comes a low, steady gnawing.']]);
      return [sight];
    };
    const told = [...await come('stair', ''), ...await come('arch', '_bones'), ...await come('arch', '')];
    expect(told).toEqual([Presence.darkness.text, 'Your hand meets bone, row on row, as high as you can reach.',
      'Cold pillars come under your hand, one and then another.']);
  });
  it('is not gone down into alone past somebody at hand who would come', async () => {
    const t = await TinyCrypt.start({ foe: 'rat' }, ['mage'], `${TinyCrypt.errand} ${TinyCrypt.hob}`);
    await t.play('To the green');
    const rows = await walk(t, x => x.where() === 't__v_crypt');
    expect(rows.slice(1)).toEqual(['Talk to Hob', 'Talk to Hob', 'Set out for the crypt']);
    expect(t.campaign.readout.partyIds.length).toBe(2);
  });
  // Set out for the vault from the road, a life is stopped on the green by the priest's call: "Go on to the founder's
  // vault" had been first there, over Hob, and in the dark of the crypt first and gold, over the torch (OR-12949).
  it('is gone on to, a journey stopped short of it, after what the aim asks first: somebody at hand, a light lit', async () => {
    const t = await TinyCrypt.start({ foe: 'rat' }, ['mage'], `${TinyCrypt.errand} ${TinyCrypt.hob}
      Item brand "a torch" is torch at v_green.`);
    const bound = { id: 't__v_crypt_vault', name: "the founder's vault", minutes: 9 };
    const led = () => {
      const { acts, offer } = Glance.held(t.glance, { bound }, t.screen);
      expect(acts.filter(a => a.continues)).toEqual([acts[0]!]);
      return [acts, offer!.primary].map(rows => rows.slice(0, 2).map(a => a.label));
    };
    await t.play('To the green');
    await t.perform(t.campaign.offered().find(o => o.schema === 'take_item')!.id);
    await walk(t, x => !!x.glance.need?.length);
    const on = "Go on to the founder's vault";
    expect(led()).toEqual([['Talk to Hob', on], ['Talk to Hob', on]]);
    await walk(t, x => x.where() === 't__v_crypt');
    expect(led()).toEqual([['Light a torch', on], ['Light a torch', on]]);
  });
  it('has somebody asked for who is on the green, and not one only told of there', async () => {
    const t = await TinyCrypt.start({ foe: 'rat' }, ['mage'], `${TinyCrypt.errand}
      Person ned "Ned" at v_shop { Role "a pedlar". Peaceable. Class warrior. Level 1. }
      Initially Assert willing(ned, party). Entity ned_word: fact "Ned, on the green, would go with you.".
      Initially Assert established(ned_word). Initially Assert knows(party, ned_word).
      Initially Assert tellsWhere(ned_word, ned, v_green). ${TinyCrypt.hob}`);
    await t.play('To the green'); await walk(t, x => !!x.glance.need?.length);
    expect(t.glance.need).toEqual(['Before you go in alone, ask Hob, at the green, to go with you.']);
  });
});

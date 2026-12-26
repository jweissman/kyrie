import { describe, expect, it } from 'bun:test';
import { AdventureLed } from './support/adventure-led';

// What a company led by the page alone is given to do in an adventure, from its road in to whoever answers for how it
// came out: the aims it follows, in order, with no page but the first without one; the ending they come to; and the
// word said after it to the one who asked for the thing, or had most to lose by it. An adventure given its aims
// (its aims.scene) has a row here, and no spec file of its own.
interface Led { adventure: string; from: string; to: string; until: string[]; answers?: string; first: string[];
  last: string[]; did?: string[]; reached: string[]; offers?: string; waits?: string }
const led: Led[] = [
  // The one choice of the Going Bank that the page leaves to the player: whether Ketter crosses or rides its hill.
  { adventure: 'goingbank', from: 'the short bridge', to: 'Sabra Yarrow, who says where Ketter will sleep and gives rope',
    until: ['osbel_choice', 'sabra_crossed'], answers: 'Say Ketter should cross', reached: ['across_gap'],
    first: ['bank_boards', 'bank_wall', 'bank_sabra', 'bank_pins', 'bank_fetch', 'bank_lamp', 'bank_reeve', 'bank_where',
      'bank_sea'], last: ['bank_line', 'bank_dusk', 'bank_wed', 'bank_dawn', 'bank_told'] },
  // Four days of it, to the Tuesday morning; what is left is to see the coaches go, at noon.
  { adventure: 'hessel', from: 'the south road', to: 'Mrs Cherrett, who gives a compass, and Kit Danby, who gives his pole',
    until: ['season_coaches'], did: ['mopsa_promise', 'remind_navvy', 'apologise_form', 'take_lease_funded', 'ask_him_open',
      'ask_last_dance'], waits: '=day 5 12:10', reached: ['last_dance'], offers: 'Kit Danby\'s chair-pole',
    first: ['season_chair', 'season_catch', 'season_hurt', 'season_legs', 'season_mopsa', 'season_jem', 'season_till',
      'season_dare', 'season_street'], last: ['season_sit', 'season_open', 'season_sunday', 'season_dress', 'season_dance',
      'season_morning', 'season_pole', 'season_coaches'] },
  { adventure: 'raingourd', from: 'the headland', to: 'Oyelle Marre, who says who carries it next year',
    until: ['oyelle_hers'], did: ['fill_ledge', 'pour_with'], reached: ['her_rain'],
    first: ['gourd_ask', 'gourd_take', 'gourd_see', 'gourd_tobi', 'gourd_fill'],
    last: ['gourd_down', 'gourd_pour', 'gourd_wait', 'gourd_rain', 'gourd_told'] },
  // Its ending is told at six in the evening, some hours after the last of them is spoken to.
  { adventure: 'stillhours', from: 'the forest road', to: 'Edda Wendle, who offers the first door\'s step',
    until: ['edda_shore'], did: ['edda_go', 'haber_fund'], waits: '=+27', reached: ['both'],
    first: ['door_hire', 'door_last', 'door_orrin', 'door_truth', 'door_crowns', 'door_alive', 'door_answer', 'door_breath',
      'door_oven', 'door_sorel', 'door_pipet', 'door_nine', 'door_first'],
    last: ['door_heart', 'door_watch', 'door_pay', 'door_mere', 'door_step'] },
  { adventure: 'tailrace', from: 'the loch road', to: 'Agnel Thord, who asked to be told', until: ['agnel_told'],
    reached: ['lit_water'], first: ['calf_see', 'calf_ask', 'calf_hay', 'calf_cocks', 'calf_mallet'], last: ['calf_told'],
    offers: 'Take two flasks of Agnel\'s lamp-oil' },
  { adventure: 'warmwall', from: 'the drove road', to: 'Maud Veale, who gives a cot on whichever side', until: ['maud_draught'],
    reached: ['door_in_the_wall'], first: ['wall_spring', 'wall_maud', 'wall_nesta', 'wall_duet', 'wall_song', 'wall_wheels',
      'wall_word', 'wall_why', 'wall_green', 'wall_pear', 'wall_step', 'wall_bar'],
    last: ['wall_osric', 'wall_tell', 'wall_bed', 'wall_maul', 'wall_arch', 'wall_told'] },
  { adventure: 'wetdrusilla', from: 'the quay road', to: 'Old Cleat, who made too much supper and gives a hammock',
    until: ['supper_given'], did: ['sunniva_supper', 'sail_home', 'alfie_told'], reached: ['hand_deep'],
    first: ['song_hire', 'song_mabin', 'song_cleat', 'song_board', 'song_supper', 'song_bartle', 'song_tune'],
    last: ['song_water', 'song_sing', 'song_ninth', 'song_ask', 'song_home', 'song_told', 'song_table'] },
];
describe('a company led by the page alone', () => {
  for (const c of led) {
    it(`is carried through ${c.adventure} from ${c.from} to ${c.to}`, async () => {
      const [act, then] = c.until, on = await (await AdventureLed.start(c.adventure)).until(act!);
      if (then) { await (await on.choose(c.answers!)).until(then); }
      expect([on.aims.slice(0, c.first.length), on.aims.slice(-c.last.length)]).toEqual([c.first, c.last]);
      expect([...on.did, ...on.aims]).toEqual(expect.arrayContaining([...c.did ?? [], c.until.at(-1)!]));
      if (c.waits) { await on.journey.play(c.waits); }
      expect(on.reached).toEqual(c.reached);
      expect(on.aimless).toBeLessThanOrEqual(1);
      if (c.offers) { expect(on.journey.offers(c.offers)).toBe(true); }
    }, 120000);
  }
});

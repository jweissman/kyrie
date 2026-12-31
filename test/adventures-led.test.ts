import { Glob } from 'bun';
import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { SceneNames, SceneScript } from 'kyr-lang';
import { AdventureLed } from './support/adventure-led';
import { Placed } from './support/placed';

// What a company led by the page alone is given to do in an adventure, from its road in to whoever answers for how it
// came out: the aims it follows, in order, with no page but the first without one; the ending they come to; and the
// word said after it to the one who asked for the thing, or had most to lose by it. An adventure given its aims
// (its aims.scene) has a row here, and no spec file of its own. Where its ending is what it comes to, `until` is that
// ending (OR-13200); and where `first` is every aim it has, there is no `last`.
interface Led { adventure: string; from: string; to: string; until: string[]; answers?: string; first: string[];
  last?: string[]; did?: string[]; reached: string[]; offers?: string[]; takes?: string; waits?: string;
  // The pages on which no aim is followed, where which comes next is the player's to say (one, where it does not say).
  pauses?: number;
  // The world it is played in, where the draw of another would end it another way.
  seed?: string }
const led: Led[] = [
  { adventure: 'borrowedbell', from: 'the bell road', to: 'Mara Venn, with a bell-piece to carry home',
    until: ['bell_restored'], reached: ['bell_restored'], first: ['bell_what', 'bell_home', 'bell_give'] },
  // The Fete's lanterns made amber before the bell, and the Warden walked over the water she had turned back from.
  { adventure: 'candlewing', from: 'the Wennock road', to: 'the far shore, with Ennor Tillet', until: ['orchard_kept'],
    did: ['oswin_blow_1', 'ennor_hush_6'], reached: ['orchard_kept'], first: ['wing_ask', 'wing_hush', 'wing_moths',
      'wing_glass', 'wing_sand', 'wing_blow', 'wing_hang', 'wing_warden', 'wing_read'],
    last: ['wing_wait', 'wing_rise', 'wing_green', 'wing_shore', 'wing_midnight', 'wing_cross', 'wing_say'] },
  // The one choice of the Going Bank that the page leaves to the player: whether Ketter crosses or rides its hill.
  { adventure: 'goingbank', from: 'the short bridge', to: 'Sabra Yarrow, who says where Ketter will sleep and gives rope',
    until: ['osbel_choice', 'sabra_crossed'], answers: 'Say Ketter should cross', reached: ['across_gap'],
    first: ['bank_boards', 'bank_wall', 'bank_sabra', 'bank_pins', 'bank_fetch', 'bank_lamp', 'bank_reeve', 'bank_where',
      'bank_sea'], last: ['bank_line', 'bank_dusk', 'bank_wed', 'bank_dawn', 'bank_told'] },
  // Two days and a night, to first light on the third; the rope and the crowbar it is led to are Moult's to sell.
  { adventure: 'haywad', from: 'the end of the Skelder road', to: 'the Dowager\'s rising', until: ['first_light'],
    did: ['buy_item', 'moult_weak', 'marit_pain', 'draw_iron_two', 'isb_bell'], reached: ['first_light'],
    first: ['moor_count', 'moor_heart', 'moor_when', 'moor_way', 'moor_rope', 'moor_tell', 'moor_splice', 'moor_weak',
      'moor_shaft', 'moor_airs', 'moor_taps', 'moor_lodger', 'moor_name', 'moor_come', 'moor_marit'],
    last: ['moor_bar', 'moor_shut', 'moor_iron', 'moor_priest', 'moor_bell', 'moor_night', 'moor_ring', 'moor_dawn'] },
  // Four days of it, to the Tuesday morning; what is left is to see the coaches go, at noon.
  { adventure: 'hessel', from: 'the south road', to: 'Mrs Cherrett, who gives a compass, and Kit Danby, who gives his pole',
    until: ['season_coaches'], did: ['mopsa_promise', 'remind_navvy', 'apologise_form', 'take_lease_funded', 'ask_him_open',
      'ask_last_dance'], waits: '=day 5 12:10', reached: ['last_dance'], offers: ['Pack › Kit Danby', 'Pack › Josiah Cherrett'],
    first: ['season_chair', 'season_catch', 'season_hurt', 'season_legs', 'season_mopsa', 'season_jem', 'season_till',
      'season_dare', 'season_street'], last: ['season_sit', 'season_open', 'season_sunday', 'season_dress', 'season_dance',
      'season_morning', 'season_pole', 'season_coaches'] },
  // Forty miles of salt in a day and a half: the rye, water and peat are bought, and the fare is lent.
  { adventure: 'leaven', from: 'the Maing road', to: 'Corsey, with bread for both shores', until: ['two_pots'],
    did: ['buy_item', 'berth_pay_1', 'feed_mother_1', 'ask_ears_1'], reached: ['two_pots'],
    first: ['mild_ask', 'mild_guard', 'mild_keep', 'mild_stores', 'mild_fare', 'mild_berth', 'mild_ear', 'mild_offer',
      'mild_listen', 'mild_out', 'mild_domes', 'mild_seams'], last: ['mild_feed', 'mild_stove', 'mild_furl', 'mild_woman',
      'mild_guild', 'mild_share', 'mild_words', 'mild_give', 'mild_left', 'mild_hoist', 'mild_eyes', 'mild_run'] },
  // The sea comes back within three hours of the lighting, or four, or five; here it is four, and the play is finished.
  { adventure: 'lowlight', from: 'the Stair road', to: 'the drowned stage, and the third act finished', seed: 'kite',
    until: ['thirty_one_years'], did: ['mg_message', 'marde_peel', 'scene_own'], reached: ['thirty_one_years'],
    first: ['ebb_ask', 'ebb_line', 'ebb_light', 'ebb_out', 'ebb_edge', 'ebb_word', 'ebb_token', 'ebb_send', 'ebb_peel',
      'ebb_past', 'ebb_with', 'ebb_stage', 'ebb_play'] },
  // And here it is three: nobody is out on the sand when it comes.
  { adventure: 'lowlight', from: 'the Stair road', to: 'the rope, where a sea two hours early is seen in',
    until: ['quiet_night'], did: ['mg_message', 'marde_peel'], reached: ['quiet_night'], first: ['ebb_ask', 'ebb_line',
      'ebb_light', 'ebb_out', 'ebb_edge', 'ebb_word', 'ebb_token', 'ebb_send', 'ebb_peel', 'ebb_watch'] },
  { adventure: 'raingourd', from: 'the headland', to: 'Oyelle Marre, who says who carries it next year',
    until: ['oyelle_hers'], did: ['fill_ledge', 'pour_with'], reached: ['her_rain'],
    first: ['gourd_ask', 'gourd_take', 'gourd_see', 'gourd_tobi', 'gourd_fill'],
    last: ['gourd_down', 'gourd_pour', 'gourd_wait', 'gourd_rain', 'gourd_told'] },
  // To the fourth night, when Cloudgate drinks to the hill's lifting; and it can come down again from where that ends.
  { adventure: 'the-grand-tour', from: 'the coast road', to: 'the North Wind, who gives a feather for his answer',
    until: ['tramontane_feather'], did: ['stairs_wait', 'perrin_goes_up', 'imogen_candles', 'imogen_go_up'], reached: [],
    first: ['fall_ask', 'fall_penny', 'fall_bylaw', 'fall_present', 'fall_why', 'fall_back', 'fall_supper', 'fall_breath',
      'fall_guards', 'fall_table', 'fall_mercy', 'fall_perrin'], last: ['fall_tell', 'fall_come', 'fall_stairs',
      'fall_hill', 'fall_coffin', 'fall_letters', 'fall_guest', 'fall_candles', 'fall_sorry', 'fall_wind', 'fall_feather'],
    takes: 'To the Gallery of Winds' },
  { adventure: 'pitchpass', from: 'the carriers\' road', to: 'the tower, which answers the glass', until: ['the_chord'],
    did: ['hob_note', 'cross_chord', 'unveil', 'await_tower'], reached: ['the_chord'], first: ['pitch_ask', 'pitch_hum',
      'pitch_stair', 'pitch_keeper', 'pitch_tell', 'pitch_set', 'pitch_cross', 'pitch_lift', 'pitch_answer'] },
  // The day before the Race and the Race: the widow's door opened to Fenn, the cock touched, and one Wish asked.
  { adventure: 'ridgerace', from: 'the Thackrow road', to: 'a Wish of the town, at the top of the spire',
    until: ['e_pip'], did: ['fenn_walk', 'hollin_open_up'], reached: ['e_pip'],
    first: ['ridge_ask', 'ridge_name', 'ridge_pip', 'ridge_walk', 'ridge_house', 'ridge_widow', 'ridge_fenn', 'ridge_hat',
      'ridge_door'], last: ['ridge_night', 'ridge_gable', 'ridge_flag', 'ridge_slope', 'ridge_through', 'ridge_run',
      'ridge_wish'] },
  { adventure: 'sennow', from: 'the tarn road', to: 'the lamp riveted at the works, with its hood on', until: ['hooded_lamp'],
    reached: ['hooded_lamp'], first: ['water_ask', 'water_two', 'water_come', 'water_swear', 'water_wait', 'water_out',
      'water_lamp', 'water_hood'] },
  // The one dark night of the year, to its dawn: the lamps drowned, and the lilies left to who may glean them.
  { adventure: 'seventhdark', from: 'the fen road', to: 'the gleaning at dawn', until: ['drowned_gleaned'],
    reached: ['drowned_gleaned'], first: ['dark_ask', 'dark_herald', 'dark_oil', 'dark_leave', 'dark_hooks', 'dark_nine'],
    last: ['dark_sink', 'dark_in', 'dark_sit', 'dark_rise', 'dark_wait', 'dark_shore', 'dark_glean', 'dark_dawn'] },
  // Its ending is told at six in the evening, some hours after the last of them is spoken to.
  { adventure: 'stillhours', from: 'the forest road', to: 'Edda Wendle, who offers the first door\'s step',
    until: ['edda_shore'], did: ['edda_go', 'haber_fund'], waits: '=+27', reached: ['both'],
    first: ['door_hire', 'door_last', 'door_orrin', 'door_truth', 'door_crowns', 'door_alive', 'door_answer', 'door_breath',
      'door_oven', 'door_sorel', 'door_pipet', 'door_nine', 'door_first'],
    last: ['door_heart', 'door_watch', 'door_pay', 'door_mere', 'door_step'] },
  // A knot at a time, and which is next the player's (OR-12783): the Lady's, the drummer's, the race and the tin, in
  // the year its world draws; then the barn, and the Stone, where burning and untying are the player's to choose.
  { adventure: 'strawking', from: 'the village street', to: 'whoever tied a knot, each given their own back',
    until: ['lay_out', 'return_knots'], answers: 'Untie each knot', reached: ['e_sworn'], pauses: 8,
    first: ['up_cake', 'up_knots', 'up_custom', 'lady_ask', 'lady_ears', 'drum_mill', 'drum_ismay', 'drum_seeks', 'drum_head',
      'drum_ass', 'drum_needs', 'drum_kit', 'race_ask', 'race_pond', 'race_dare', 'race_told', 'race_say'],
    last: ['tin_harp', 'tin_tin', 'tin_dai', 'tin_read', 'bean_tinker', 'bell_sit', 'up_hear', 'race_barn', 'race_chair',
      'up_marged', 'drum_oath', 'up_out', 'up_stone'] },
  // Two nights of it: Posy asks the hill on the first, and on the second it has thought.
  { adventure: 'soulby', from: 'the dale road', to: 'Posy Ketterick, in the hollow the hill has left',
    until: ['posy_after'], did: ['posy_gentle', 'ask_hill', 'posy_yes', 'sing_still', 'play_last'], reached: ['told_at_last'],
    first: ['hill_see', 'hill_wait', 'hill_tune', 'hill_tell', 'hill_ask', 'hill_hear'],
    last: ['hill_pipe', 'hill_sing', 'hill_play', 'hill_told'] },
  // The sow is fed and the marked wheels burned on the first day, and Imelda told that Quarn is ready; how the Tasting
  // was is Affery's to say, in the days after.
  { adventure: 'bearsrind', from: 'the road into Quarn', to: 'Affery Blaise, who pays in cheese',
    until: ['owed_wheel'], did: ['leave_share'], reached: ['e_share'],
    first: ['drift_ask', 'drift_see', 'drift_tell', 'drift_smell', 'drift_work', 'drift_nose', 'drift_long', 'drift_share',
      'drift_pick', 'drift_leave'],
    last: ['drift_byre', 'drift_dair', 'drift_cause', 'drift_kiln', 'drift_ready', 'drift_noon', 'drift_wheel'] },
  // Three days of it: the Stone sings at evening and Tamsen hums at night, and the Trial is moved up the hill between
  // them. The Run and the Scar come on the third afternoon, and Osmund says afterward what he made of it.
  { adventure: 'lastnote', from: 'the dale road', to: 'Eben Hobbet, who gives up the purse', until: ['hob_purse'],
    did: ['tam_come'], reached: ['whole_dale'],
    first: ['note_dog', 'note_crooks', 'note_hour', 'note_out', 'note_tell', 'note_ewes', 'note_beck', 'note_vouch',
      'note_reeve', 'note_wind', 'note_lift', 'note_dark', 'note_hum', 'note_home', 'note_come', 'note_whistle'],
    last: ['note_run', 'note_down', 'note_after', 'note_purse'] },
  // One day of it, by two clocks: the clerk's hour from ten, the joiner's chest at eleven, and the cellar at three. The
  // post is set by the middle of the afternoon, and Mr. Whistler told what was in Lot 41 before he sells it.
  { adventure: 'lotforty', from: 'the lane to Larkhall', to: 'the cabbages, where Tuck and Gurda look at one hand and the other',
    until: ['g_meet'], did: ['w_job', 'call_vent', 'd_key', 'wn_down', 'post_set', 'post_letgo', 'w_free'], reached: ['e_kept'],
    first: ['lot_ask', 'lot_ten', 'lot_book', 'lot_ring', 'lot_tools', 'lot_cat', 'lot_vent', 'lot_gurda', 'lot_key', 'lot_mother'],
    last: ['lot_give', 'lot_post', 'lot_letgo', 'lot_free', 'lot_meet'] },
  // Sweeping Day from the company's first hour in the square, and the ember up the Hearth with the bell to come.
  { adventure: 'smoor', from: 'the road under the crag', to: 'the Master Sweep, who asks how it went', until: ['mossop_same'],
    did: ['mossop_go', 'mossop_men', 'jonty_charcoal', 'feed_ember', 'bring_pim', 'give_pot_alive'], reached: ['e_pot'],
    // The way down and who dug there are asked of Mossop while the company is in his kitchen for the pipe, so that
    // neither is ever the aim followed: it had gone for the fuel and walked back to him (OR-14013).
    first: ['ember_ask', 'ember_pipe', 'ember_fed', 'ember_fuel', 'ember_poles', 'ember_prop', 'ember_spade',
      'ember_dig', 'ember_seam', 'ember_feed', 'ember_up', 'ember_hall'], last: ['ember_after'] },
  // The three days of the wake: the buyer sat beside her, the kiln sworn to, and four true things said to her.
  // The Reeve is told what was heard before she is asked what she remembers (29 December: each step says whose room to
  // go to, so this one is led to and no longer passed over).
  { adventure: 'kettlewarm', from: 'the fell road', to: 'the Reeve, in a dale with a fire of its own',
    until: ['h_after_flown'], did: ['sit_hour', 'h_hearth', 'say_hettie', 'say_wystan', 'say_marjory', 'say_dill'],
    reached: ['e_rose'], first: ['wake_ask', 'wake_sit', 'wake_hour', 'wake_buyer', 'wake_reeve',
      'wake_remember', 'wake_beans', 'wake_kiln', 'wake_sworn', 'wake_knight', 'wake_child', 'wake_say'],
    last: ['wake_dusk', 'wake_answer', 'wake_after'] },
  { adventure: 'tailrace', from: 'the loch road', to: 'Agnel Thord, who asked to be told', until: ['agnel_told'],
    reached: ['lit_water'], first: ['calf_see', 'calf_ask', 'calf_hay', 'calf_cocks', 'calf_mallet'], last: ['calf_told'],
    offers: ['Take two flasks of Agnel\'s lamp-oil'] },
  { adventure: 'warmwall', from: 'the drove road', to: 'Maud Veale, who gives a cot on whichever side', until: ['maud_draught'],
    reached: ['door_in_the_wall'], first: ['wall_spring', 'wall_maud', 'wall_nesta', 'wall_duet', 'wall_song', 'wall_wheels',
      'wall_word', 'wall_why', 'wall_green', 'wall_pear', 'wall_step', 'wall_bar'],
    last: ['wall_osric', 'wall_tell', 'wall_bed', 'wall_maul', 'wall_arch', 'wall_told'] },
  { adventure: 'weatherdrove', from: 'the salt road', to: 'a word to Dorcas Shale, and rain on Wickering',
    until: ['the_whole_rain'], did: ['look_closely', 'dorcas_letter', 'cover_heaps', 'walk_up', 'keep_still'],
    reached: ['the_whole_rain'], first: ['drove_ask', 'drove_where', 'drove_late', 'drove_glass', 'drove_grower',
      'drove_desk', 'drove_letter'], last: ['drove_tell', 'drove_smoke', 'drove_salt', 'drove_walk', 'drove_still',
      'drove_turn'] },
  // Both of what stops the orchard, and the fourth morning, when its ending is told.
  { adventure: 'windfall', from: 'the sea-bank road', to: 'Hythe on the fourth morning', until: ['both_banks'],
    did: ['ellery_scion', 'graft_scion', 'tamsin_bar'], reached: ['both_banks'], first: ['orchard_ask', 'orchard_why',
      'orchard_lean', 'orchard_pear', 'orchard_settle', 'orchard_tell', 'orchard_cut', 'orchard_graft', 'orchard_stop',
      'orchard_bar', 'orchard_way'], last: ['orchard_ebb', 'orchard_wheel', 'orchard_back', 'orchard_dawn'] },
  { adventure: 'wetdrusilla', from: 'the quay road', to: 'Old Cleat, who made too much supper and gives a hammock',
    until: ['supper_given'], did: ['sunniva_supper', 'sail_home', 'alfie_told'], reached: ['hand_deep'],
    first: ['song_hire', 'song_will', 'song_mabin', 'song_alfie', 'song_cleat', 'song_board', 'song_supper', 'song_tiggs',
      'song_bartle', 'song_tune'],
    last: ['song_water', 'song_sing', 'song_ninth', 'song_ask', 'song_home', 'song_told', 'song_table'] },
];
// The lesser ends of them, where the company goes its own way at some point (what it plays there), and what the same
// person says to it then.
const otherwise: { adventure: string; way: string; from: string; plays: string[]; to: string; says?: string;
  sees?: string; never?: string[] }[] = [
  { adventure: 'raingourd', way: 'fills the gourd from the pool', from: 'oyelle_carry', plays: ['>praingourd__pool',
    'Fill the gourd from the pool', '>praingourd__waterfront', 'Pour the gourd out'], to: 'oyelle_goat', says: 'Goat' },
  { adventure: 'raingourd', way: 'does not ask Oyelle down', from: 'oyelle_carry', plays: ['>praingourd__cove', 'Talk to Tobi',
    'ledge behind the falls', 'Ask him to come with you', '>praingourd__pool', 'Follow Tobi in', '>praingourd__waterfront',
    'Pour the gourd out'], to: 'oyelle_heard', says: 'I heard it come down' },
  { adventure: 'tailrace', way: 'leaves the calf in the race', from: 'calf_see', plays: ['=day 4 09:00', '>ptailrace__yard',
    'whether the wheel will turn'], to: 'agnel_lost', says: 'I grind with my back to it' },
  { adventure: 'warmwall', way: 'leaves the wall standing', from: 'wall_tell', plays: ['=day 3 21:30'], to: 'maud_even',
    says: 'Even' },
  // Perrin at his own letting-down, the company beside him until it would have been over: his mother knows him, and
  // nobody speaks over the empty box or lets it down a second time.
  { adventure: 'the-grand-tour', way: 'stays at the rail with Perrin past noon', from: 'perrin_goes_up',
    plays: ['=day 3 13:30'], to: 'perrin_goes_up', sees: 'You are thin',
    never: ['chime against the stone', 'The footmen take the ropes', 'let the ropes go', 'let go the ropes'] },
];
// An aim's `toward` finds a person by a word of their role before it finds a place by its id (OR-12094): "toward deck"
// had been toward Tiggs, "the deck boy", on the quay. Each adventure's scenes, read as the language reads them.
const misnamed = (dir: string): string[] => {
  const read = (kind: string) => [...new Glob(`*.${kind}`).scanSync(dir)].map(f => readFileSync(`${dir}/${f}`, 'utf8'));
  const scenes = read('scene'), kyr = read('kyr'), names = SceneNames.of(scenes.map(t => SceneScript.read(t)), kyr);
  const declared = new Set([...kyr, ...scenes].flatMap(t => [...t.matchAll(/\bplace (\w+) "/gi)].map(m => m[1]!)));
  return scenes.flatMap(t => [...t.matchAll(/^(\w+):.*; toward (\w+)$/gm)]).filter(([, , to]) => declared.has(to!)
    && names.toward(to!) !== to).map(([, aim, to]) => `${aim} toward ${to}`);
};
describe('an adventure\'s aims', () => {
  it('that name a place lead to it, and to nobody whose role has its word in it', () => {
    expect([...new Glob('*/aims.scene').scanSync('data/adventures')].flatMap(f => misnamed(dirname(`data/adventures/${f}`))))
      .toEqual([]);
  }, 60000);
});
describe('a company led by the page alone', () => {
  for (const c of led) {
    it(`is carried through ${c.adventure} from ${c.from} to ${c.to}`, async () => {
      const [act, then] = c.until, start = await AdventureLed.start(c.adventure, undefined, undefined, c.seed);
      const on = await start.until(act!);
      if (then) { await (await on.choose(c.answers!)).until(then); }
      const last = c.last ?? c.first;
      expect([on.aims.slice(0, c.first.length), on.aims.slice(-last.length)]).toEqual([c.first, last]);
      expect([...on.did, ...on.aims, ...on.reached]).toEqual(expect.arrayContaining([...c.did ?? [], c.until.at(-1)!]));
      if (c.waits) { await on.journey.play(c.waits); }
      expect(on.reached).toEqual(c.reached);
      expect(on.aimless).toBeLessThanOrEqual(c.pauses ?? 1);
      expect((c.offers ?? []).filter(row => !on.journey.offers(row))).toEqual([]);
      if (c.takes) { expect(on.journey.takes(c.takes)).toBe(true); }
    }, 120000);
  }
  for (const c of otherwise) {
    it(`is answered for it in ${c.adventure} where it ${c.way}`, async () => {
      const on = await (await AdventureLed.start(c.adventure)).until(c.from);
      await (await on.choose(...c.plays)).until(c.to);
      expect(on.did).toContain(c.to);
      if (c.says) { expect(on.heard(c.says)).toBe(true); }
      if (c.sees) { expect(on.told(c.sees)).toBe(true); }
      expect((c.never ?? []).filter(words => on.told(words))).toEqual([]);
    }, 120000);
  }
});
// Whoever is still in the Lull at midnight is shut in for six days, and every aim of the story waits for its morning:
// a led life stayed for supper on Linger green, and went from room to room of sleepers with nothing to do (OR-12488).
describe('The Lull: a company its dark has caught', () => {
  it('is led to who is rowing on the tarn, told both ways out of it, and led out by the Gap', async () => {
    const led = await AdventureLed.start('the-lull');
    await led.choose('Sixways street$', 'To the Fold-stone$', 'Sit down by the Fold-stone', 'To the Tump\'s shoulder',
      'To Linger green', '=23:30', 'Wait › An hour');
    await led.until('hail_hob', 20);
    expect(led.aims).toEqual(['obj_in_the_dark']);
    // By the weir, never by the Mill, which he has just warned them from; and then, out, to wait for the next.
    await led.until('obj_wait_for_lull', 30);
    expect(led.aims).toEqual(['obj_in_the_dark', 'obj_out_of_dark', 'obj_into_gap', 'obj_through_gap', 'obj_wait_for_lull']);
    expect(led.told('beside a spring, into an ordinary night')).toBe(true);
    expect(led.told('The Mill\'s ground floor')).toBe(false);
    // The page before a light is lit, and the page that offers the aim.
    expect(led.aimless).toBeLessThanOrEqual(2);
  }, 300000);
});
// The cut waits for nobody: a company that hears of the wake and goes elsewhere comes back to a dale with snow in it.
describe('Kettlewarm, with nobody there to stop it', () => {
  it('is cut at the third dusk, says so to whoever comes back, and is empty nine days after', async () => {
    const { journey } = await AdventureLed.start('kettlewarm');
    await journey.play('^To Brazier Square');
    Placed.at(journey, 'host__green', false);
    await journey.play('==day 5 09:00');
    expect(journey.check('reached(e_cut)')).toBe(false);
    Placed.at(journey, 'pkettlewarm__road', false);
    await journey.play('^To Brazier Square');
    expect(journey.check('reached(e_away)')).toBe(true);
    await journey.play('==day 14 09:00', '=+1');
    expect(journey.check('emptied(party)')).toBe(true);
    expect(journey.at('hettie')).not.toBe('pkettlewarm__square');
  }, 120000);
});

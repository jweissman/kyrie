import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { Campaign } from '../src/campaign/campaign';
import { owner, storeOf, prepare, prepareFor, press, road } from './support/field-magic';
import { Tiny } from './support/tiny';
import { offered } from './support/mint';
import { adept, foe, lookup, trial } from './support/spell-trial';

const restoredWorld = (t: Tiny) => Campaign.restore(JSON.parse(JSON.stringify(t.campaign.save()))).world;
const now = (t: Tiny) => t.world.number(ModuleWriter.call('watch', 'clock')) * 10
  + t.world.number(ModuleWriter.call('minuteHand', 'clock'));
const watchesLeft = (t: Tiny, id: string) => (t.world.number(ModuleWriter.call('spellUntil', 't__green',
  't__member_party_1', id)) - now(t)) / 10;

describe('magical signatures', () => {
  it('reveals a permanent rune and remembers its writer after dismissal and a reload', async () => {
    const t = await road(false, 2, 13, true);
    await prepare(t, 'arcane_mark');
    await prepareFor(t, 't__party_2', 'detect_magic', 'read_magic');
    const before = structuredClone(storeOf(t).get(owner).state.ready);
    await press(t, 'sign_site(');
    expect(restoredWorld(t).related('inscribed')).toHaveLength(1);
    expect(offered(t, 'sign_site(')).toBeUndefined();
    expect(offered(t, 'read_inscription(')).toBeUndefined();
    await press(t, 'survey_magic(');
    expect(t.world.related('readSignature')).toHaveLength(0);
    await press(t, 'read_inscription(');
    expect(t.world.test(ModuleWriter.call('readSignature', 't__member_party_2', 't__member_party_1'))).toBeTrue();
    await press(t, 'dismiss_mark(');
    const world = restoredWorld(t);
    expect(world.related('inscribed')).toHaveLength(0);
    expect(world.related('readSignature')).toHaveLength(1);
    expect(storeOf(t).get(owner).state.ready).toEqual(before);
  });
  it('lets a cleric see a placed ward without naming it', async () => {
    const t = await road(true, 2, 17, true);
    await prepareFor(t, 't__party_2', 'arcane_mark');
    await prepare(t, 'dimensional_lock_divine', 'detect_magic_divine', 'read_magic_divine');
    await press(t, 'ward_travel(');
    await press(t, 'sign_site(');
    await press(t, 'survey_magic(');
    expect(t.world.related('watchedAura')).toHaveLength(1);
    expect(t.world.related('identifiedAura')).toHaveLength(0);
    await press(t, 'read_inscription(');
    expect(t.world.test(ModuleWriter.call('readSignature', 't__member_party_1', 't__member_party_2'))).toBeTrue();
  });
});

describe('arcane passages and privacy', () => {
  it('scouts a route without visiting it and distinguishes an aura from its identity', async () => {
    for (const greater of [false, true]) {
      const t = await road(false, 1, 17), prefix = greater ? 'greater_' : '';
      await prepare(t, prefix + 'prying_eyes');
      await press(t, 'send_eyes(');
      expect(t.world.test(ModuleWriter.call('charted', 'party', 't__cave'))).toBeTrue();
      expect(t.world.test(ModuleWriter.call('been', 'party', 't__cave'))).toBeFalse();
      await prepare(t, 'dimensional_lock', prefix + 'arcane_sight');
      await press(t, 'ward_travel(');
      await press(t, 'survey_magic(');
      expect(t.world.related(greater ? 'identifiedAura' : 'watchedAura')).toHaveLength(1);
      expect(t.world.related('identifiedAura')).toHaveLength(greater ? 1 : 0);
      await press(t, 'go(t__path');
      const sight = ModuleWriter.call('surveying', 'party', 't__cave', prefix + 'arcane_sight');
      expect(t.world.test(sight)).toBeTrue();
      await t.perform('wait');
      expect(t.world.test(sight)).toBeFalse();
    }
  });
  it('follows a silver cord home across planes without a second slot', async () => {
    const t = await road(false, 2, 17);
    await prepare(t, 'astral_projection');
    await press(t, 'project_astral(');
    expect(t.where()).toBe('t__hillside');
    expect(storeOf(t).get(owner).state.ready![8]).toEqual([]);
    expect(restoredWorld(t).related('silverCord')).toHaveLength(1);
    await press(t, 'end_projection(');
    expect(t.where()).toBe('t__green');
    expect(t.world.related('silverCord')).toHaveLength(0);
  });
  it('pays on inscription and returns through a single-use token without draining the circle', async () => {
    const t = await road(false, 1, 17);
    await prepare(t, 'refuge_token');
    await press(t, 'bind_refuge(');
    await prepare(t, 'teleportation_circle');
    await press(t, 'draw_circle(');
    expect(restoredWorld(t).related('circleExit')).toHaveLength(1);
    expect(watchesLeft(t, 'teleportation_circle')).toBe(17);
    expect(storeOf(t).get(owner).state.ready![8]).toEqual([]);
    await press(t, 'cross_circle(');
    expect(t.where()).toBe('t__square');
    await press(t, 'break_refuge(');
    expect(t.where()).toBe('t__green');
    await press(t, 'cross_circle(');
    expect(t.where()).toBe('t__square');
    expect(offered(t, 'break_refuge(')).toBeUndefined();
  });
  it('closes a saved circle at its deadline and withdraws the crossing', async () => {
    const t = await road(false, 1, 17);
    await prepare(t, 'teleportation_circle');
    await press(t, 'draw_circle(');
    const clock = ModuleWriter.call('watch', 'clock');
    const deadline = t.world.number(clock) + watchesLeft(t, 'teleportation_circle');
    const saved = restoredWorld(t);
    expect(saved.related('circleExit')).toHaveLength(1);
    t.campaign.commitWorld(saved);
    for (let i = 1; i < 17; i++) { await t.perform('wait'); }
    expect(t.world.number(clock)).toBe(deadline - 1);
    expect(offered(t, 'cross_circle(')).toBeDefined();
    await t.perform('wait');
    expect(t.world.number(clock)).toBe(deadline);
    expect(offered(t, 'cross_circle(')).toBeUndefined();
    expect(restoredWorld(t).related('circleExit')).toHaveLength(0);
    expect(t.where()).toBe('t__green');
  });
  it('shuts the view when a friend enters a warded place', async () => {
    for (const id of ['screen', 'screen_divine', 'mages_private_sanctum']) {
      const t = await road(id === 'screen_divine', 1, 17);
      await prepare(t, id, id === 'screen_divine' ? 'scrying_divine' : 'scrying');
      await press(t, 'hide_from_scrying(');
      expect(watchesLeft(t, id)).toBe(144);
      await press(t, 'scry_briefly(');
      expect(t.world.number(ModuleWriter.call('scryUntil', 'party', 't__nell'))
        - now(t)).toBe(17);
      t.campaign.commitWorld(t.world.apply([{ kind: 'assert', call: ModuleWriter.call('at', 't__nell', 't__green') }]));
      expect(t.world.test(ModuleWriter.call('seesThrough', 'party', 't__nell'))).toBeFalse();
    }
  });
});

describe('petitions in the world', () => {
  it('checks resistance only once over the storm and abandons it on another action', () => {
    const id = 'storm_of_vengeance', caster = adept([id, 'wait']), defender = foe();
    defender.statuses.push({ id: 'resistant_to_spells', remaining: 10, amount: 80 });
    const { cast, context } = trial(caster, [defender]);
    cast(id, defender.id);
    cast(id, defender.id);
    expect(defender.hp).toBe(300);
    expect(context.events.filter(e => e.type === 'resist')).toHaveLength(1);
    cast('wait');
    expect(caster.channel).toBeUndefined();
    cast(id, defender.id);
    expect(context.events.filter(e => e.type === 'resist')).toHaveLength(2);
  });
  it('lets either tradition inscribe fear and persuasion without a hit point pool', () => {
    for (const [id, status, remaining] of [['symbol_of_fear', 'fear', 17],
      ['symbol_of_persuasion', 'charmed', 10200]] as const) {
      for (const key of [id, id + '_arcane']) {
        const caster = key === id
          ? { ...adept([key]), classId: 'cleric', wisdom: 22 } : adept([key]), victim = foe();
        trial(caster, [victim]).cast(key, victim.id);
        expect(victim.statuses[0]).toMatchObject({ id: status, remaining });
      }
    }
  });
  const house = (id: string, more = '') => Tiny.start(`
    Place hall "the hall" is room indoors.
    Company party "You" of 1 at hall.
    Person keeper "Nell" at hall { Role "an innkeeper". Peaceable. Offers lodging "a bed" for 1 coin. }
    Initially Assert soured(keeper, party). Initially Assert refusesService(keeper, party).
    Initially Set quantity(party, gold) to 10. ${more}
    Goal false.`, { horizon: ['roles', 'elements'], party: [{ raceId: 'human', name: 'Rowan',
    classId: id === 'miracle' || id === 'bless' ? 'cleric' : 'mage', level: 17, abilities: [id] }] });
  const hungry = (id: string, state = '') => Tiny.start(`
    Place green "the green" is room outdoors.
    Place store "the store" is room indoors.
    Passage door "the door" is door between green and store.
    Thing lock "the padlock" on door {
      State locked blocking "".
      State open "The padlock hangs open.".
      Change pick "Pick the lock" from locked to open needing lockwork.
    }
    Initially Assert state(lock, locked).
    Company party "You" of 1 at green.
    ${state}
    Goal false.`, { horizon: ['canon', 'probing'], party: [{ name: 'Rowan', raceId: 'human',
    classId: id.includes('wish') ? 'mage' : 'cleric', level: 17, abilities: [id] }] });
  it('clears a real obstruction with the authored state change and keeps it open on reload', async () => {
    const t = await hungry('miracle');
    await prepare(t, 'miracle');
    expect(offered(t, 'change_thing(')).toBeUndefined();
    const led = t.look().glance.acts, command = offered(t, 'miracle_clear(');
    expect(led.some(row => row.for === command || row.command === command), JSON.stringify(led)).toBeTrue();
    await press(t, 'miracle_clear(');
    expect(t.world.test(ModuleWriter.call('changedBy', 't__lock', 'party'))).toBeTrue();
    expect(storeOf(t).get(owner).state.ready![8]).toEqual([]);
    const back = Campaign.restore(JSON.parse(JSON.stringify(t.campaign.save())));
    expect(back.world.test(ModuleWriter.call('state', 't__lock', 't__open'))).toBeTrue();
    await press(t, 'go(');
  });
  it('resets an overdue meal for a day with the feast or a petition, without adding rations', async () => {
    for (const [id, price] of [['heroes_feast', 0], ['miracle', 0], ['wish', 5000], ['limited_wish', 300]] as const) {
      const t = await hungry(id, 'Initially Assert hungry(party).');
      const lease = storeOf(t).acquire([owner]);
      try {
        lease.creatures[0]!.state.experience = 293500 + price;
        lease.commit(lease.creatures);
      } finally { lease.release(); }
      await prepare(t, id);
      const meal = ModuleWriter.call('nextMeal', 'party'), watch = ModuleWriter.call('watch', 'clock');
      const start = t.world.number(watch);
      await press(t, id + '_meal(');
      const blessing = storeOf(t).get(owner).state.conditions.find(s => s.id === 'feasted');
      if (id === 'limited_wish') { expect(blessing).toBeUndefined(); }
      else {
        expect(t.world.number(watch) - start).toBe(7);
        expect(blessing).toMatchObject({ clock: 'world-time', remaining: 72 });
        expect(blessing!.tempHp).toBeGreaterThanOrEqual(9);
        expect(blessing!.tempHp).toBeLessThanOrEqual(16);
      }
      expect(t.world.number(meal)).toBeGreaterThanOrEqual(start + 144);
      expect(t.world.related('hungry')).toHaveLength(0);
      expect(t.world.number(ModuleWriter.call('quantity', 'party', 'rations'))).toBe(0);
      expect(storeOf(t).get(owner).state.experience).toBe(293500);
      expect(storeOf(t).get(owner).state.ready![lookup(id).spell!.level - 1]).toEqual([]);
    }
  });
  it('opens a refused bed, paying for the petition without casting its battle effect', async () => {
    for (const [id, price] of [['wish', 5000], ['limited_wish', 300], ['miracle', 0]] as const) {
      const t = await house(id), action = id + '_welcome(';
      const lease = storeOf(t).acquire([owner]);
      try {
        lease.creatures[0]!.state.experience = 293500 + price;
        lease.commit(lease.creatures);
      } finally { lease.release(); }
      await prepare(t, id);
      expect(offered(t, 'take_lodging(')).toBeUndefined();
      const command = offered(t, action);
      const led = t.look().glance.acts;
      expect(led.length).toBeLessThanOrEqual(4);
      expect(led.some(row => row.for === command || row.command === command), JSON.stringify(led)).toBeTrue();
      expect(command).toBeDefined();
      await t.perform(command!);
      const state = storeOf(t).get(owner).state;
      expect(state.experience).toBe(293500);
      expect(state.ready![lookup(id).spell!.level - 1]).toHaveLength(0);
      expect(t.world.related('exposedTo')).toHaveLength(0);
      expect(t.world.number(ModuleWriter.call('standingWith', 't__keeper', 'party'))).toBe(1);
      expect(offered(t, action)).toBeUndefined();
      expect(offered(t, 'take_lodging(')).toBeDefined();
      const back = Campaign.restore(JSON.parse(JSON.stringify(t.campaign.save())));
      // Brought round is no longer soured, and nothing of it is kept that would undo what they are soured by next
      // (roles.kyr's brought_round, OR-13170).
      for (const kept of ['soured', 'sweetened', 'refusesService']) {
        expect(back.world.test(ModuleWriter.call(kept, 't__keeper', 'party'))).toBeFalse();
      }
      expect(() => back.execute(command!)).toThrow('Unavailable');
    }
  });
  it('opens a night conversation with Whim or Bless without granting a combat bonus', async () => {
    for (const id of ['whim', 'bless']) {
      const t = await house(id, 'Initially Assert travelsWith(keeper, party).');
      await prepare(t, id);
      await press(t, 'wait_for_dark');
      t.campaign.commitWorld(t.world.apply([{ kind: 'assert', call: ModuleWriter.call('hushed', 't__keeper') }]));
      await press(t, 'break_silence(');
      expect(t.world.related('hushed')).toHaveLength(0);
      const state = storeOf(t).get(owner).state;
      expect(state.conditions.some(s => s.id === 'blessed')).toBeFalse();
      if (id === 'whim') { expect(state.daily?.used?.whim).toBe(1); }
      else { expect(state.ready![0]).toHaveLength(0); }
    }
  });
  it('keeps a creditor’s refusal and the caster’s level floor', async () => {
    const debt = await house('miracle', 'Initially Assert inDebtTo(party, keeper).');
    await prepare(debt, 'miracle');
    expect(offered(debt, 'miracle_welcome(')).toBeUndefined();
    const poor = await house('wish');
    await prepare(poor, 'wish');
    expect(offered(poor, 'wish_welcome(')).toBeUndefined();
  });
});

describe('watching from afar', () => {
  it('follows a consenting friend until the scrying clock expires without granting a visit', async () => {
    for (const divine of [true, false]) {
      const t = await road(divine, 1, 17), id = divine ? 'greater_scrying' : 'greater_scrying_arcane';
      await prepare(t, id);
      const watch = ModuleWriter.call('watch', 'clock'), start = t.world.number(watch);
      const until = ModuleWriter.call('scryUntil', 'party', 't__nell');
      const chart = (place: string) => t.world.test(ModuleWriter.call('chart', 'party', 't__' + place));
      expect(chart('terrace')).toBeFalse();
      await press(t, 'scry_person(');
      expect(t.world.number(until) - now(t)).toBe(17 * 60);
      expect(chart('terrace')).toBeTrue();
      expect(storeOf(t).get(owner).state.ready![6]).toEqual([]);
      t.campaign.commitWorld(t.world.apply([{ kind: 'assert', call: ModuleWriter.call('at', 't__nell', 't__summit') }]));
      expect(chart('terrace')).toBeFalse();
      expect(chart('summit')).toBeTrue();
      t.campaign.commitWorld(t.world.apply([{ kind: 'set', call: until, value: ModuleWriter.number(start) }]));
      expect(chart('summit')).toBeFalse();
      await t.perform('wait');
      expect(t.world.related('scrying')).toHaveLength(0);
    }
  });
});

describe('travel by a prepared spell', () => {
  it('learns an unvisited location only after casting and can use it for a later journey', async () => {
    for (const divine of [true, false]) {
      const t = await road(divine, 1, 17), id = divine ? 'discern_location' : 'discern_location_arcane';
      const way = divine ? 'miracle' : 'wish';
      const lease = storeOf(t).acquire([owner]);
      try {
        lease.creatures[0]!.state.experience = 298500;
        lease.commit(lease.creatures);
      } finally { lease.release(); }
      await prepare(t, id, way);
      const find = () => t.journey.choices().map(c => c.command ?? '');
      const arrival = () => find().find(c => c.startsWith(way + '_journey(') && c.includes('t__terrace'));
      expect(arrival()).toBeUndefined();
      expect(find().some(c => c.startsWith(way + '_journey(') && c.includes('t__hillside'))).toBe(!divine);
      expect(find().some(c => c.startsWith(way + '_journey(') && c.includes('t__shut'))).toBeFalse();
      const command = find().find(c => c.startsWith('locate_person(') && c.includes(id));
      expect(command).toBeDefined();
      expect(command).not.toContain('terrace');
      await t.perform(command!);
      expect(t.world.test(ModuleWriter.call('charted', 'party', 't__terrace'))).toBeTrue();
      expect(t.world.test(ModuleWriter.call('been', 'party', 't__terrace'))).toBeFalse();
      expect(storeOf(t).get(owner).state.ready![7]).toEqual([]);
      expect(arrival()).toBeDefined();
      await t.perform(arrival()!);
      expect(t.where()).toBe('t__terrace');
      expect(storeOf(t).get(owner).state.ready![8]).toEqual([]);
      expect(storeOf(t).get(owner).state.experience).toBe(divine ? 298500 : 293500);
      expect(t.world.related('exposedTo')).toHaveLength(0);
    }
  });
  it('keeps Dimensional Lock at the place through a save and expires it while the caster is away', async () => {
    for (const divine of [false, true]) {
      const t = await road(divine, 1, 17);
      const lock = divine ? 'dimensional_lock_divine' : 'dimensional_lock';
      const gate = divine ? 'planar_gate_divine' : 'planar_gate';
      const travel = divine ? 'word_of_recall' : 'greater_teleport';
      const shift = divine ? 'plane_shift_divine' : 'plane_shift';
      await prepare(t, lock, gate, travel, shift);
      expect(offered(t, shift + '(')).toBeDefined();
      if (divine) { await press(t, 'name_sanctuary('); }
      const stale = offered(t, gate + '(');
      expect(stale).toBeDefined();
      const until = ModuleWriter.call('spellUntil', 't__green', 't__member_party_1', lock);
      await press(t, 'ward_travel(');
      expect(t.world.number(until) - now(t)).toBe(17 * 1440);
      expect(storeOf(t).get(owner).state.ready![7]).toEqual([]);
      expect(offered(t, gate + '(')).toBeUndefined();
      expect(offered(t, travel + '(')).toBeUndefined();
      expect(offered(t, shift + '(')).toBeUndefined();
      const saved = Campaign.restore(JSON.parse(JSON.stringify(t.campaign.save())));
      expect(() => saved.execute(stale!)).toThrow('Unavailable');
      expect(saved.world.related('placedSpell')).toMatchObject([{ args: ['t__green', 't__member_party_1', lock] }]);
      await press(t, 'go(t__path');
      expect(offered(t, gate + '(')).toBeDefined();
      const destinations = () => t.journey.choices().map(c => c.command).filter(id => id.startsWith(travel + '('));
      expect(destinations().some(id => id.includes('t__green'))).toBeFalse();
      if (!divine) { expect(destinations().some(id => id.includes('t__square'))).toBeTrue(); }
      // Bring the deadline forward to exercise the actual expiry tick without simulating seventeen days.
      t.campaign.commitWorld(t.world.apply([{ kind: 'set', call: until, value: ModuleWriter.number(now(t) + 10) }]));
      await t.perform('wait');
      expect(t.world.related('placedSpell')).toHaveLength(0);
      const back = destinations().find(id => id.includes('t__green'));
      expect(back).toBeDefined();
      await t.perform(back!);
      expect(t.where()).toBe('t__green');
    }
  });
  it('dispels only the caster’s own lock and keeps the other caster’s ward in force', async () => {
    const t = await road(false, 2, 17, true);
    await prepare(t, 'dimensional_lock', 'dispel_magic', 'planar_gate');
    await press(t, 'ward_travel(');
    await prepareFor(t, 't__party_2', 'dimensional_lock', 'greater_dispel_magic');
    await press(t, 'ward_travel(');
    expect(t.world.related('placedSpell')).toHaveLength(2);
    await press(t, 'dispel_own(t__member_party_1,dimensional_lock,dispel_magic)');
    expect(storeOf(t).get(owner).state.ready![2]).toEqual([]);
    expect(t.world.related('placedSpell')).toMatchObject([{ args: ['t__green', 't__member_party_2', 'dimensional_lock'] }]);
    expect(offered(t, 'planar_gate(')).toBeUndefined();
    await press(t, 'dispel_own(');
    expect(t.world.related('placedSpell')).toHaveLength(0);
    await press(t, 'planar_gate(');
    expect(t.where()).toBe('t__hillside');
  });
  it('takes the company to the Fire threshold on a fifth-level prayer', async () => {
    const t = await road(true, 2, 9);
    await prepare(t, 'plane_shift_divine');
    await press(t, 'plane_shift_divine(');
    expect(t.where()).toBe('inner_fire_threshold');
    expect(storeOf(t).get(owner).state.ready![4]).toEqual([]);
  });
  it('opens a Gate only to a visited open place across planes and carries the whole company', async () => {
    for (const id of ['planar_gate', 'planar_gate_divine']) {
      const t = await road(id.endsWith('divine'), 2, 17);
      await prepare(t, id);
      const choices = t.journey.choices().map(c => c.command).filter(c => c.startsWith(id + '('));
      expect(choices).toHaveLength(1);
      expect(choices[0]).toContain('t__hillside');
      await t.perform(choices[0]!);
      expect(t.where()).toBe('t__hillside');
      expect(storeOf(t).get(owner).state.ready![8]).toEqual([]);
      expect(t.campaign.events.at(-1)!.combat.filter(e => e.type === 'travel'))
        .toMatchObject([{ actor: owner, detail: 't__hillside' }]);
      expect(offered(t, id + '(')).toBeUndefined();
    }
  });
});

describe('scouting and magical writing', () => {
  it('erases a revealed and recognised rune without forgetting its writer', async () => {
    const t = await road(false, 2, 13, true);
    await prepare(t, 'arcane_mark');
    await prepareFor(t, 't__party_2', 'detect_magic', 'read_magic', 'erase');
    await press(t, 'sign_site(');
    await press(t, 'survey_magic(');
    expect(offered(t, 'erase_rune(')).toBeUndefined();
    await press(t, 'read_inscription(');
    await press(t, 'erase_rune(');
    const world = restoredWorld(t);
    expect(world.related('inscribed')).toHaveLength(0);
    expect(world.related('readSignature')).toHaveLength(1);
    expect(storeOf(t).get('t__party_2').state.ready![0]).toEqual([]);
  });
  it('scouts without a visit and moves only a mobile eye, alerting a watcher on its return', async () => {
    for (const id of ['arcane_eye', 'clairaudience_clairvoyance', 'clairaudience_clairvoyance_divine']) {
      const t = await road(id.endsWith('_divine'), 2, 13, true);
      await prepareFor(t, 't__party_2', 'detect_scrying');
      await prepare(t, id);
      await press(t, 'detect_sensors(');
      await press(t, 'look_beyond(');
      expect(t.where()).toBe('t__green');
      expect(t.world.test(ModuleWriter.call('charted', 'party', 't__cave'))).toBeTrue();
      expect(t.world.test(ModuleWriter.call('been', 'party', 't__cave'))).toBeFalse();
      const restored = restoredWorld(t);
      expect(restored.related('sensor')).toHaveLength(1);
      t.campaign.commitWorld(restored);
      expect(t.world.number(ModuleWriter.call('sensorUntil', 't__member_party_1', id)) - now(t)).toBe(13);
      expect(t.world.related('noticedSensor')).toHaveLength(0);
      if (id === 'arcane_eye') {
        await press(t, 'guide_eye(');
        expect(t.world.related('noticedSensor')).toHaveLength(1);
      } else { expect(offered(t, 'guide_eye(')).toBeUndefined(); }
      await t.perform('wait');
      expect(t.world.related('sensor')).toHaveLength(1);
      if (id === 'arcane_eye') {
        await press(t, 'guide_eye(');
        expect(t.world.related('sensor')).toHaveLength(1);
        await press(t, 'guide_eye(');
      } else { await t.perform('wait'); }
      expect(t.world.related('sensor')).toHaveLength(0);
      expect(t.world.related('noticedSensor')).toHaveLength(0);
    }
  });
  it.each(['false_vision', 'false_vision_divine'])('hides the people in %s from a remote friend', async id => {
    const divine = id.endsWith('_divine'), t = await road(divine, 1, 17);
    await prepare(t, id, divine ? 'scrying_divine' : 'scrying');
    await press(t, 'mask_site(');
    expect(watchesLeft(t, id)).toBe(102);
    await press(t, 'scry_briefly(');
    expect(t.world.test(ModuleWriter.call('seesThrough', 'party', 't__nell'))).toBeTrue();
    t.campaign.commitWorld(t.world.apply([{ kind: 'assert', call: ModuleWriter.call('at', 't__nell', 't__green') }]));
    expect(t.world.test(ModuleWriter.call('seesThrough', 'party', 't__nell'))).toBeFalse();
  });
});

describe('cleric field versions', () => {
  it('pays the cleric slots for a vision, a token and a silver cord', async () => {
    const t = await road(true, 1, 17);
    await prepare(t, 'scrying_divine', 'refuge_token_divine', 'astral_projection_divine');
    await press(t, 'scry_briefly(');
    expect(t.world.related('glimpse')).toHaveLength(1);
    await press(t, 'bind_refuge(');
    expect(t.world.related('returnToken')).toHaveLength(1);
    await press(t, 'project_astral(');
    expect(t.where()).toBe('t__hillside');
    expect(restoredWorld(t).related('silverCord')).toHaveLength(1);
    for (const level of [5, 7, 9]) { expect(storeOf(t).get(owner).state.ready![level - 1]).toEqual([]); }
    await press(t, 'end_projection(');
    expect(t.where()).toBe('t__green');
  });
  it('keeps the omen for half an hour without visiting the next place', async () => {
    const t = await road(true, 1, 7);
    await prepare(t, 'augury_divine');
    await press(t, 'seek_omen(');
    expect(restoredWorld(t).related('quietOmen')).toHaveLength(1);
    expect(t.where()).toBe('t__green');
    expect(storeOf(t).get(owner).state.ready![1]).toEqual([]);
    for (let i = 0; i < 3; i++) { await t.perform('wait'); }
    expect(t.world.related('quietOmen')).toHaveLength(0);
  });
});

import { describe, expect, it } from 'bun:test';
import { Content } from '../src/content';
import { Battle } from '../src/arena';
import { ModuleWriter } from 'kyr-lang';
import { Campaign } from '../src/campaign/campaign';
import { FieldUse } from '../src/campaign/field-use';
import { Items } from '../src/campaign/items';
import { CreatureFacts } from '../src/campaign/creature-facts';
import { CombatProjection } from '../src/combat-projection';
import { CreatureStore } from '../src/creature-store';
import { Effects } from '../src/effects';
import { ItemCatalog } from '../src/item-catalog';
import { KindDefenses } from '../src/kind-defenses';
import { owner, storeOf, prepare, prepareFor, press, road } from './support/field-magic';
import { Fighting } from '../src/rules/fighting';
import { Tiny } from './support/tiny';
import { body, offered, play, start } from './support/mint';
import { adept, content, foe, lookup, trial } from './support/spell-trial';

const restoredWorld = (t: Tiny) => Campaign.restore(JSON.parse(JSON.stringify(t.campaign.save()))).world;
const watchesLeft = (t: Tiny, id: string) => t.world.number(ModuleWriter.call('spellUntil', 't__green',
  't__member_party_1', id)) - t.world.number(ModuleWriter.call('watch', 'clock'));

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
  it('shuts the view when a friend enters a warded place', async () => {
    for (const id of ['screen', 'mages_private_sanctum']) {
      const t = await road(false, 1, 17);
      await prepare(t, id, 'scrying');
      await press(t, 'hide_from_scrying(');
      expect(watchesLeft(t, id)).toBe(144);
      await press(t, 'scry_briefly(');
      expect(t.world.number(ModuleWriter.call('scryUntil', 'party', 't__nell'))
        - t.world.number(ModuleWriter.call('watch', 'clock'))).toBe(1);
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
      expect(back.world.test(ModuleWriter.call('sweetened', 't__keeper', 'party'))).toBeTrue();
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
      expect(t.world.number(until)).toBe(start + 102);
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
      const clock = ModuleWriter.call('watch', 'clock'), start = t.world.number(clock);
      const until = ModuleWriter.call('spellUntil', 't__green', 't__member_party_1', lock);
      await press(t, 'ward_travel(');
      expect(t.world.number(until)).toBe(start + 17 * 144);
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
      t.campaign.commitWorld(t.world.apply([{ kind: 'set', call: until, value: ModuleWriter.number(t.world.number(clock) + 1) }]));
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
  it('lands both lists at a visited open square on this plane for one slot', async () => {
    for (const id of ['greater_teleport', 'greater_teleport_travel', 'teleport', 'shadow_walk']) {
      const t = await road(id.endsWith('travel'));
      await prepare(t, id);
      const choices = t.journey.choices().map(c => c.command).filter(c => c?.startsWith(id + '('));
      expect(choices).toHaveLength(1);
      expect(choices[0]).toContain('t__square');
      await t.perform(choices[0]!);
      expect(t.where()).toBe('t__square');
      expect(t.campaign.events.at(-1)!.combat.filter(e => e.type === 'travel'))
        .toMatchObject([{ actor: owner, detail: 't__square' }]);
      expect(storeOf(t).get(owner).state.ready![lookup(id).spell!.level - 1]).toEqual([]);
      if (lookup(id).spell!.level === 7) { expect(offered(t, id + '(')).toBeUndefined(); }
      else { expect(offered(t, id + '(')).toContain('t__green'); }
    }
  });
  it('keeps a sanctuary and spends the prayer on return', async () => {
    const t = await road(true);
    await prepare(t, 'word_of_recall');
    await press(t, 'name_sanctuary(');
    expect(storeOf(t).get(owner).state.ready![5]).toContain('word_of_recall');
    expect(offered(t, 'word_of_recall(')).toBeUndefined();
    await press(t, 'go(t__path');
    expect(t.where()).toBe('t__cave');
    await press(t, 'word_of_recall(');
    expect(t.where()).toBe('t__green');
    expect(storeOf(t).get(owner).state.ready![5]).toEqual([]);
  });
  it('keeps a party too large to carry together and leaves the slot ready', async () => {
    const t = await road(false, 6);
    await prepare(t, 'greater_teleport');
    expect(offered(t, 'greater_teleport(')).toBeUndefined();
    expect(storeOf(t).get(owner).state.ready![6]).toContain('greater_teleport');
  });
});

describe('repairs in the field', () => {
  it('mends the vent of one solved coffer and takes the treasure without the frost', async () => {
    const t = await start('mint_4', '', body, 'mage');
    await prepare(t, 'mend_object');
    const spell = 'loose_at(t__member_party_1,mend_object,t__mint_4_box)';
    expect(offered(t, spell)).toBeUndefined();
    await play(t, '4_try0');
    await press(t, spell);
    expect(t.world.one('state', 't__mint_4_box')).toBe('t__open');
    expect(t.campaign.events.at(-1)!.combat.some(e => e.type === 'damage')).toBe(false);
    expect(offered(t, 't__mint_4_pry')).toBeUndefined();
    expect(offered(t, spell)).toBeUndefined();
    await play(t, 'take_out(t__mint_4_loot0');
    expect(t.screen.items.some(i => i.kind === 'golden_torc')).toBe(true);
  });
  it('reserves the broken wheel for Make Whole and lets a cleric mend the link', async () => {
    const t = await Tiny.start(`
      Place yard "the yard" is room.
      Thing link "a split link" at yard { State cracked "Split.". State fixed "Whole.". }
      Thing wheel "a shattered wheel" at yard { State cracked "Broken.". State fixed "Whole.". }
      Initially Assert repairTo(link, cracked, fixed). Initially Assert smallBreak(link).
      Initially Assert repairTo(wheel, cracked, fixed).
      Company party "You" of 1 at yard. Goal false.`, { horizon: ['elements', 'probing', 'care'],
      party: [{ name: 'Ia', raceId: 'human', classId: 'cleric', level: 5, traits: ['oceanist'] }] });
    await prepare(t, 'make_whole', 'mend_object_divine');
    const cast = 'loose_at(t__member_party_1,';
    expect(offered(t, cast + 'mend_object_divine,t__wheel')).toBeUndefined();
    await press(t, cast + 'mend_object_divine,t__link');
    expect(t.world.one('state', 't__link')).toBe('t__fixed');
    expect(offered(t, cast + 'make_whole,t__link')).toBeUndefined();
    expect(t.world.one('state', 't__wheel')).toBe('t__cracked');
    await press(t, cast + 'make_whole,t__wheel');
    expect(t.world.one('state', 't__wheel')).toBe('t__fixed');
    expect(storeOf(t).get(owner).state.ready![1]).toEqual([]);
  });
});

const armed = (id: string, level = 17) => {
  const mage = adept([id], level);
  if (id.endsWith('_divine')) { mage.classId = 'cleric'; }
  const hero = CombatProjection.creature(foe('hero')), other = CombatProjection.creature(foe('other'));
  hero.state.inventory = [{ id: 'a', definition: 'longsword', equipped: true }, { id: 'b', definition: 'longsword' }];
  return new CreatureStore(ItemCatalog.canon, [CombatProjection.creature(mage), hero, other]);
};
const wield = (s: CreatureStore, id = 'hero') =>
  Effects.combatant(CombatProjection.fighter(s.catalog, s.get(id), 'fighters'));
const enchant = (s: CreatureStore, ability: string) =>
  FieldUse.perform(s, ['mage', 'hero'], { caster: 'mage', target: 'hero', ability, seed: 'anvil' });

describe('magic on a particular weapon', () => {
  it('offers an armed companion in the field and spends the slot on the blade', async () => {
    const t = await road();
    await prepare(t, 'greater_magic_weapon');
    const act = 'field_spell(t__member_party_1,greater_magic_weapon,t__member_party_2)';
    await press(t, act);
    expect(wield(storeOf(t), 't__party_2').weapon.enhancement).toBe(3);
    expect(storeOf(t).get(owner).state.ready![2]).toEqual([]);
    expect(offered(t, act)).toBeUndefined();
  });
  it('follows the blade between hands, passes the unicorn’s guard and expires', () => {
    for (const id of ['magic_weapon', 'magic_weapon_divine', 'greater_magic_weapon', 'greater_magic_weapon_divine']) {
      const greater = id.startsWith('greater'), n = greater ? 4 : 1;
      const s = armed(id), plain = wield(s);
      enchant(s, id);
      const w = wield(s);
      expect(Fighting.toHit(w) - Fighting.toHit(plain)).toBe(n);
      expect(Fighting.weaponDamage(w, 6, false).amount - Fighting.weaponDamage(plain, 6, false).amount).toBe(n);
      expect(Fighting.touchChance(w, plain, false)).toBe(Fighting.touchChance(plain, plain, false));
      const unicorn = content.creature('unicorn', 'u', 'goblins');
      expect(KindDefenses.through(unicorn, { amount: 14, bonus: 0, type: 'slashing', tags: Fighting.tags(w.weapon) },
        false).bypassed).toEqual([{ defense: 'reduction', amount: 10, by: 'magic' }]);
      Items.equip(s, 'hero', 'b');
      expect(wield(s).weapon.enhancement).toBeUndefined();
      Items.transfer(s, { id: 'a', worn: true }, 'hero', 'other');
      expect(wield(s, 'other').weapon.enhancement).toBe(n);
      const held = s.get('other').state.conditions.find(c => c.source === 'a')!;
      expect(held.remaining).toBe(greater ? 102 : 170);
      expect(held.dispellable).toBe(true);
      for (let i = 0; i < (greater ? 102 : 2); i++) { FieldUse.advance(s, i, []); }
      expect(wield(s, 'other').weapon.enhancement).toBeUndefined();
    }
  });
  it('keeps the stronger enchantment, caps it at five and ends it on release', () => {
    const id = 'greater_magic_weapon', s = armed(id, 20);
    const mage = s.acquire(['mage']);
    try {
      mage.creatures[0]!.state.learnedAbilities.push('magic_weapon');
      mage.commit(mage.creatures);
    } finally { mage.release(); }
    enchant(s, id);
    enchant(s, 'magic_weapon');
    expect(wield(s).weapon.enhancement).toBe(5);
    Items.drop(s, 'hero', 'a');
    expect(s.get('hero').state.conditions.filter(c => c.source === 'a')).toEqual([]);
  });
  it('offers a held weapon, never a bare hand or an already magical blade', () => {
    const s = armed('magic_weapon');
    const targets = ['hero', 'other'].map(id => CombatProjection.fighter(s.catalog, s.get(id), 'fighters'));
    const magic = { ...foe('wonder'), team: 'fighters' as const };
    magic.equipment.weapon = { ...s.catalog.weapon('bolt_blade'), instance: 'bolt' };
    const b = new Battle({ id: 'hand', combatants: [adept(['magic_weapon']), ...targets, magic, foe()],
      abilities: Content.abilities }, 'hand');
    expect(b.legalCommands().filter(c => c.ability === 'magic_weapon').map(c => c.target)).toEqual(['mage', 'hero']);
    b.step(b.legalCommands().find(c => c.ability === 'magic_weapon' && c.target === 'hero')!);
    const hero = b.state.combatants.find(f => f.id === 'hero')!;
    expect(Effects.combatant(hero).weapon.enhancement).toBe(1);
    expect(hero.statuses.find(s => s.id === 'enchanted_weapon')?.source).toBe('a');
  });
  it('uses the wand’s own level and charges in the field and keeps battle-only wards for battle', () => {
    const items = { twig: { name: 'twig', description: 'A slender twig.',
      category: 'consumable', use: 'Cast armor on ally.', charges: 2, casterLevel: 1, source: { kyr: true } } };
    const catalog = ItemCatalog.of({ items });
    const c = CombatProjection.creature(adept([]));
    c.state.inventory = [{ id: 'twig1', definition: 'twig' }];
    const s = new CreatureStore(catalog, [c]);
    Items.consume(s, { owner: 'mage', target: 'mage', id: 'twig1', seed: 'oak' });
    expect(s.get('mage').state.conditions).toContainEqual(expect.objectContaining({
      id: 'mage_armored', remaining: 6, casterLevel: 1 }));
    expect(s.get('mage').state.inventory![0]!.charges).toBe(1);
    expect(CreatureFacts.relief(ItemCatalog.canon, 'wand_of_blur')).toBeUndefined();
  });
});

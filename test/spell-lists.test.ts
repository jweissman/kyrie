import { describe, expect, it } from 'bun:test';
import { Advancement } from '../src/rules/advancement';
import { ItemCatalog } from '../src/item-catalog';
import { Effects } from '../src/effects';
import { Battle } from '../src/arena';
import { SpellModes } from '../src/rules/spell-modes';
import { Targeting } from '../src/rules/targeting';
import { Dispel } from '../src/rules/dispel';
import { Canon } from '../src/canon/canon';
import { SpellTurning } from '../src/spell-wards';
import { adept, foe, lookup, trial } from './support/spell-trial';
import { Content } from '../src/content';
import type { CreatureStore } from '../src/creature-store';
import { SpellFidelity } from '../src/cli/srd-spell-fidelity';
import { Creation } from '../src/rules/creation';
import { Tiny } from './support/tiny';
import versions from '../data/catalog/spell-versions.json';

const room = [
  'Place p "the taproom" is room.',
  'Person tilda "Tilda" at p { Role "a dealer in skins". Peaceable. }',
  'Entity uneasy: fact "Tilda fears the ring under the bench.".',
  'Initially Assert feels(tilda, uneasy).',
  'Company party "You" of 1 at p.', 'Goal false.',
].join('\n');
const student = async (classId: string, spells: string[]) => {
  const t = await Tiny.start(room, { party: [{ name: 'Aud', raceId: 'human', classId, level: 5 }],
    horizon: ['canon', 'minds', 'belongings'] });
  const lease = (t.campaign as unknown as { creatures: CreatureStore }).creatures.acquire(['t__party_1']);
  try {
    const c = lease.creatures[0]!;
    for (const id of spells) {
      if (![...c.base.abilities, ...c.state.learnedAbilities].includes(id)) { c.state.learnedAbilities.push(id); }
    }
    lease.commit(lease.creatures);
  } finally { lease.release(); }
  return t.perform('wait');
};
const casts = (t: Tiny, action: string) => t.journey.choices().map(c => c.command)
  .filter(c => c.startsWith(action + '('));
const slots = (t: Tiny) => t.campaign.readout.creatures.find(c => c.id === t.campaign.readout.partyIds[0])!
  .state.slots!.reduce((a, b) => a + b, 0);

describe('the same spell on different lists', () => {
  it('can teach every counted title at its printed level to a playable specialist', () => {
    const content = new Content('book-audit');
    for (const [classId, tradition] of [['mage', 'arcane'], ['cleric', 'divine']] as const) {
      const reachable = new Set<string>();
      for (const way of Canon.classes[classId]!.specializations!) {
        const student = content.createCreature(ItemCatalog.canon, way, {
          raceId: 'human', classId, traits: [way], level: 17 });
        student.state.advances = { spells: 1, qualities: 0 };
        const known = [...student.base.abilities, ...student.state.learnedAbilities];
        for (const id of [...known, ...Advancement.learnable(student)]) {
          const spell = Canon.abilities[id]?.spell;
          if (spell?.tradition === tradition) { reachable.add(spell.level + '/' + SpellFidelity.map[id]); }
        }
      }
      // Derive the promised titles independently of the manifest, using the actual class list and slot.
      for (let level = 0; level <= 9; level++) {
        const missing = Creation.spellbook(tradition, level).filter(id => {
          const title = SpellFidelity.map[id];
          return title && SpellFidelity.listed(SpellFidelity.spells[title]!, tradition) === level
            && !reachable.has(level + '/' + title);
        });
        expect(missing, classId + ' ' + level).toEqual([]);
      }
    }
  });
  it('distinguishes class prayers from versions borrowed at another level or from another list', () => {
    for (const [id, key] of Object.entries(SpellFidelity.map)) {
      const spell = Canon.abilities[id]?.spell;
      if (!spell) { continue; }
      const borrowed = spell.tradition === 'divine' && SpellFidelity.spells[key]!.levels.Clr !== spell.level;
      expect(!!spell.domainOnly, id).toBe(borrowed);
    }
  });
  it('uses each list’s level and keeps the spell’s effects and subschool', () => {
    for (const [id, v] of Object.entries(versions)) {
      const master = Content.ability(v.from)!, spell = Content.ability(id)!, line = spell.spell!;
      const srd = SpellFidelity.map[v.from]!;
      expect(SpellFidelity.map[id], id).toBe(srd);
      expect(line.level, id).toBe(SpellFidelity.spells[srd]!.levels[v.list]!);
      expect(line.subschool, id).toBe(master.spell!.subschool);
      expect(line.tradition, id).not.toBe(master.spell!.tradition);
      expect(Creation.spellbook(line.tradition, line.level, line.domain ?? line.school, true), id).toContain(id);
      expect(spell.area, id).toBe(master.area);
      if (line.level === master.spell!.level) { expect(spell.effects, id).toEqual(master.effects); }
    }
    expect(JSON.stringify(Canon.abilities.cone_of_cold_divine!.effects)).toContain('16 + floor');
    expect(JSON.stringify(Canon.abilities.cone_of_cold!.effects)).toContain('15 + floor');
  });
  it('lets either reader uncover a concealed fact once and spends the slot', async () => {
    for (const [calling, spell] of [['mage', 'mind_reading'], ['cleric', 'detect_thoughts_divine']] as const) {
      const t = await student(calling, [spell]);
      expect(casts(t, 'read_thought')).toEqual([]);
      await t.play('Talk to Tilda');
      const before = slots(t), options = casts(t, 'read_thought');
      expect(options).toHaveLength(1);
      await t.perform(options[0]!);
      expect(t.world.test({ kind: 'call', name: 'knows', args: ['party', 't__uneasy'] })).toBe(true);
      expect(slots(t)).toBe(before - 1);
      expect(casts(t, 'read_thought')).toEqual([]);
    }
  });
  it('pays for a berry and a vial and puts each in the company’s pack', async () => {
    const t = await student('cleric', ['goodberry', 'create_poison']);
    const held = (kind: string) => t.world.related('ownedItem').filter(r => t.world.one('itemKind', r.args[0]!) === kind);
    for (const [action, item] of [['make_goodberry', 'goodberry_consumable'], ['make_venom', 'poison_vial']] as const) {
      const before = slots(t), count = held(item).length, options = casts(t, action);
      expect(options).toHaveLength(1);
      await t.perform(options[0]!);
      expect(held(item)).toHaveLength(count + 1);
      expect(slots(t)).toBe(before - 1);
    }
  });
});

describe('named immunities', () => {
  it('blocks one spell per four levels and replaces the earlier ward', () => {
    const mage = { ...adept(['spell_immunity', 'greater_spell_immunity'], 15), classId: 'cleric', wisdom: 22 };
    const enemy = foe(), ward = (id: string) => SpellTurning.ward(lookup(id), enemy, mage);
    const { cast } = trial(mage, [enemy]);
    cast('spell_immunity');
    expect(ward('fireball')).toBe('Spell Immunity');
    expect(ward('magic_missile')).toBe('Spell Immunity');
    expect(ward('scorching_ray')).toBeUndefined();
    cast('greater_spell_immunity');
    expect(ward('fireball')).toBeUndefined();
    expect(ward('horrid_wilting')).toBe('Greater Spell Immunity');
    expect(ward('polar_ray')).toBeUndefined();
    expect(ward('acid_arrow')).toBeUndefined();
    expect(mage.statuses).toMatchObject([{ id: 'greater_spell_immunity', amount: 3, remaining: 1500 }]);
    const foeMage = { ...adept(['disintegrate']), id: 'opponent', team: enemy.team };
    const fight = trial(foeMage, [mage]);
    fight.cast('disintegrate', mage.id);
    expect(fight.context.events).toContainEqual(expect.objectContaining({ type: 'intercept',
      ward: 'Greater Spell Immunity' }));
    expect(mage.hp).toBe(200);
  });
});

describe('shared spell properties', () => {
  it('keeps definite descriptors and instantaneous durations on every mapped list', () => {
    for (const [id, key] of Object.entries(SpellFidelity.map)) {
      const source = SpellFidelity.spells[key]!, spell = lookup(id).spell!;
      const tags = source.descriptors.filter(d => /^[a-z-]+$/.test(d) && d !== 'creation');
      expect(spell.descriptors ?? [], id).toEqual(tags.sort());
      expect(!!spell.instantaneous, id).toBe(['Instantaneous', 'Instantaneous; see text',
        'Instantaneous (1 round); see text'].includes(source.duration));
    }
  });

  it('stops death spells before saves, including a copied spell, without stopping every lethal effect', () => {
    const mage = { ...adept(['power_word_kill', 'wish']), experience: 298500 }, victim = foe();
    victim.hp = 80;
    victim.statuses.push({ id: 'death_ward', remaining: 8 });
    const { cast, context } = trial(mage, [victim]);
    cast('power_word_kill', victim.id);
    cast('wish__finger_of_death', victim.id);
    expect(context.events.filter(e => e.type === 'intercept')).toHaveLength(2);
    expect(context.events.some(e => e.type === 'save')).toBeFalse();
    expect(victim.hp).toBe(80);
    expect(mage.slots![8]).toBe(0);
    expect(mage.experience).toBe(293500);
    expect(SpellTurning.ward(lookup('miracle__destruction'), mage, victim)).toBe('Death Ward');
    expect(SpellTurning.ward(lookup('disintegrate'), mage, victim)).toBeUndefined();
  });

  it('wards one listener without silencing the wail for the others', () => {
    const mage = adept(['wail_of_the_banshee']), first = foe('first'), next = foe('next');
    first.statuses.push({ id: 'death_ward', remaining: 8 });
    const { cast, context } = trial(mage, [first, next]);
    cast('wail_of_the_banshee', first.id);
    expect(first.hp).toBe(300);
    expect(context.events.flatMap(e => e.type === 'save' ? [e.target] : [])).toEqual(['next']);
  });

  it('keeps the source Hit Dice or the scroll level for later dispelling', () => {
    const actor = new Content('wards').creature('owlbear/fell', 'owl', 'goblins', 1);
    const { context } = trial(actor, []);
    context.spell = true;
    expect(Dispel.metadata({}, context).casterLevel).toBe(5);
    expect(Dispel.metadata({}, { ...context, castingLevel: 3 }).casterLevel).toBe(3);
  });

  it('checks the nature of the target even for a spell without a save', () => {
    const mage = adept(['irresistible_dance']), dead = new Content('wards').creature('zombie', 'z', 'goblins');
    expect(SpellTurning.ward(lookup('wish__irresistible_dance'), mage, dead)).toBe('Mind-affecting immunity');
    expect(SpellTurning.ward(lookup('wail_of_the_banshee_death'), mage, dead)).toBe('Death immunity');
    const brave = foe();
    brave.statuses.push({ id: 'feasted', remaining: 12 });
    expect(SpellTurning.ward(lookup('phantasmal_killer'), mage, brave)).toBe('Fear immunity');
    expect(SpellTurning.ward(lookup('irresistible_dance'), mage, brave)).toBeUndefined();
  });

  it('checks an opposed spell once even from a neutral caster', () => {
    const mage = { ...adept(['nightmare_arcane', 'magic_missile']), alignment: 'neutral' as const }, victim = foe();
    mage.equipment.modifiers.spellPenetration = 2;
    victim.statuses.push({ id: 'holy_aura', remaining: 8 });
    const { cast, context } = trial(mage, [victim]);
    cast('nightmare_arcane', victim.id);
    expect(context.events.filter(e => e.type === 'resist')).toMatchObject([{ difficulty: 25 }]);
    const check = context.events.find(e => e.type === 'resist')!;
    expect(check.rolled).toBe(check.die + check.level + 2);
    cast('magic_missile', victim.id);
    expect(context.events.filter(e => e.type === 'resist')).toHaveLength(1);
    expect(context.spellProfile).toBeUndefined();
  });

  it('leaves the injury from an instant intact when magic is stripped', () => {
    const mage = adept(['flare', 'slow']), victim = foe();
    const { cast, context } = trial(mage, [victim]);
    cast('flare', victim.id);
    cast('slow', victim.id);
    expect(victim.statuses.map(s => s.id)).toContain('dazzled');
    expect(Dispel.conditions(victim.statuses, context, 'all')).toMatchObject([{ casterLevel: 17, id: 'srd_slowed' }]);
    expect(Content.ability('extend_spell__nightmare_arcane')).toBeUndefined();
  });
});

describe('arcane confinement and shadow magic', () => {
  it('offers every ninth-level reference title in its arcane school', () => {
    for (const [key, spell] of Object.entries(SpellFidelity.spells)) {
      if (spell.levels['Sor/Wiz'] !== 9) { continue; }
      const book = Creation.spellbook('arcane', 9, spell.school, true);
      expect(book.map(id => SpellFidelity.map[id]), key).toContain(key);
    }
  });
  it('requires both a failed Will save and a successful bargain for planar service', () => {
    for (const id of ['lesser_planar_binding', 'planar_binding', 'greater_planar_binding']) {
      const outcomes = new Set<string>();
      for (let i = 0; i < 64 && outcomes.size < 3; i++) {
        const mage = { ...adept([id]), charisma: i % 2 ? 1 : 40 };
        const { cast, context } = trial(mage, [foe()], 'binding' + i);
        cast(id);
        const saved = context.events.find(e => e.type === 'save')!.success;
        const deal = context.events.find(e => e.type === 'check');
        expect(!!deal).toBe(!saved);
        expect(context.fighters.length).toBe(deal?.success ? 3 : 2);
        expect(mage.slots![lookup(id).spell!.level - 1]).toBe(1);
        outcomes.add(saved ? 'resisted' : deal!.success ? 'agreed' : 'refused');
      }
      expect(outcomes.size, id).toBe(3);
    }
  });
  it('dismisses a timed summon and lends negative energy to an undead ally', () => {
    const mage = adept(['dismissal', 'enervation']), friend = { ...foe('friend'), team: mage.team, traits: ['undead'] };
    const enemy = { ...foe(), summonedRounds: 8, summoner: 'other' };
    const { cast, context } = trial(mage, [friend, enemy]);
    cast('enervation', friend.id);
    expect(friend.statuses[0]?.id).toBe('lesser_negative_vigour');
    cast('dismissal', enemy.id);
    expect(context.events.some(e => e.type === 'dismiss' && e.target === enemy.id)).toBeTrue();
  });
  it('binds a fallen enemy and closes the raising target to its own party', () => {
    const mage = adept(['soul_bind']), body = { ...foe('body'), hp: 0 }, other = foe();
    const b = new Battle({ id: 'gem', combatants: [mage, body, other], abilities: Content.abilities }, 'gem');
    const bind = b.legalCommands().find(c => c.ability === 'soul_bind')!;
    expect(bind?.target).toBe(body.id);
    const events = b.step(bind);
    expect(events).toContainEqual(expect.objectContaining({ type: 'status', detail: 'soul_bound' }));
    const dead = b.state.combatants.find(f => f.id === body.id)!;
    expect(Targeting.candidates('dead ally', other, [dead])).toEqual([]);
  });
  it('keeps a lone caster from losing the battle by sequestering themselves', () => {
    const b = new Battle({ id: 'alone', combatants: [adept(['sequester']), foe()], abilities: Content.abilities }, 'one');
    expect(b.acting).toBe('mage');
    expect(b.legalCommands().some(c => c.ability === 'sequester')).toBeFalse();
  });
  it('ends resistance without a death and lets Freedom rescue a captive while the fight lasts', () => {
    for (const id of ['forcecage', 'resilient_sphere', 'telekinetic_sphere', 'imprisonment', 'temporal_stasis', 'binding',
      'trap_the_soul']) {
      const mage = { ...adept([id]), strength: 90 }, captive = foe(), defender = { ...adept(['freedom']),
        id: 'priest', team: captive.team };
      trial(mage, [captive]).cast(id, captive.id);
      expect(Effects.modifiers(captive).untargetable, id).toBeTrue();
      trial(defender, [captive]).cast('freedom', captive.id);
      expect(captive.statuses, id).toHaveLength(0);
    }
    const b = new Battle({ id: 'cell', combatants: [adept(['forcecage']), foe()], abilities: Content.abilities }, 'cell');
    b.step({ actor: 'mage', ability: 'forcecage', target: 'foe' });
    expect(b.state.outcome).toBe('fighters');
    expect(b.state.combatants.find(f => f.id === 'foe')!.hp).toBe(300);
  });
  it('checks disbelief once per shadow and witness and gives the ally only its share of health', () => {
    for (const [id, percent] of [['shadow_conjuration', 20], ['greater_shadow_conjuration', 60], ['shades', 80]] as const) {
      const mage = adept([id]), victim = foe('foe', 100), { cast, context } = trial(mage, [victim]);
      cast(id);
      const shade = context.fighters.at(-1)!;
      expect(shade.shadow?.percent).toBe(percent);
      const summon = 'summon_monster_' + (percent === 20 ? 'iii' : percent === 60 ? 'vi' : 'viii');
      const real = trial(adept([summon]), [foe()]);
      real.cast(summon);
      const source = real.context.fighters.at(-1)!;
      expect(shade.raceId).toBe(source.raceId);
      expect(shade.maxHp).toBe(Math.max(1, Math.floor(source.maxHp * percent / 100)));
      expect(shade.summonedRounds).toBe(17);
      for (let i = 0; i < 2; i++) {
        Effects.damage(victim, { type: 'fire', amount: 50, triggers: false }, { ...context, actor: shade });
      }
      expect(context.events.filter(e => e.type === 'save')).toHaveLength(1);
      const damage = context.events.flatMap(e => e.type === 'damage' ? [e.amount] : []);
      // A fixed blow isolates the fraction from the creature's own rolled bonus damage.
      expect(damage).toHaveLength(2);
      const plain = { ...foe('plain'), shadow: shade.shadow };
      expect(Effects.damage(victim, { type: 'fire', amount: 50, triggers: false },
        { ...context, actor: plain })).toBe(percent / 2);
    }
  });
  it('gives Eyebite a new subject each round for one round per three levels', () => {
    const mage = adept(['eyebite'], 12), targets = [foe('one'), foe('two')];
    const { cast } = trial(mage, targets);
    cast('eyebite', 'one');
    expect(mage.channel?.remaining).toBe(3);
    expect(() => cast('eyebite', 'one')).toThrow('Already targeted');
    cast('eyebite', 'two');
    expect(mage.channel?.remaining).toBe(2);
    expect(mage.slots![5]).toBe(1);
  });
  it('resolves the compulsion, physical and illusion families against eligible subjects', () => {
    for (const [id, status] of [['mislead', 'greater_invisible'], ['persistent_image', 'false_double'],
      ['permanent_image', 'false_double'], ['project_image', 'false_double'], ['statue', 'stone_hide'],
      ['sequester', 'sheltered_sleep']] as const) {
      const mage = adept([id]);
      trial(mage, [foe()]).cast(id);
      expect(mage.statuses.map(s => s.id), id).toContain(status);
    }
    for (const [id, status] of [['mass_suggestion', 'calmed'], ['suggestion', 'calmed'], ['mind_fog', 'weakened_will'],
      ['baleful_polymorph', 'small_animal'], ['polymorph_any_object', 'small_animal'], ['eyebite', 'sickened_gaze'],
      ['reverse_gravity', 'inverted'], ['repulsion', 'rearward'], ['symbol_of_sleep', 'enchanted_slumber'],
      ['symbol_of_pain', 'symbol_pain'], ['antipathy', 'fear'], ['sympathy', 'fascinated']] as const) {
      const target = { ...foe(), alignment: 'neutral evil' as const };
      trial(adept([id]), [target]).cast(id, target.id);
      expect(target.statuses.map(s => s.id), id).toContain(status);
    }
  });
  it('uses the illusion slot for both disbelief and the copied save', () => {
    const spells = ['shadow_conjuration', 'greater_shadow_conjuration', 'shades', 'shadow_evocation',
      'greater_shadow_evocation'];
    for (const id of SpellModes.choices(spells)) {
      expect(lookup(id)?.spell?.school, id).toBe('illusion');
      expect(lookup(id).description).toContain(lookup(id.split('__')[1]!).name);
    }
    for (const id of ['shadow_evocation', 'greater_shadow_evocation__fireball']) {
      const victim = foe('foe', 100), { cast, context } = trial(adept([id.split('__')[0]!]), [victim]);
      cast(id, victim.id);
      const dc = 16 + lookup(id).spell!.level;
      expect(context.events.flatMap(e => e.type === 'save' ? [e.difficulty] : [])).toEqual([dc, dc]);
      expect(300 - victim.hp).toBeLessThanOrEqual(60 * lookup(id).spell!.shadow! / 100);
    }
  });
});

it('checks Shades against each witness once at the original caster level before disbelief', () => {
  const mage = adept(['shades']), victim = foe();
  victim.statuses.push({ id: 'resistant_to_spells', remaining: 20, amount: 80 });
  const { cast, context } = trial(mage, [victim]);
  cast('shades');
  const actor = context.fighters.at(-1)!;
  for (let i = 0; i < 2; i++) {
    Effects.damage(victim, { type: 'fire', amount: 50, triggers: false }, { ...context, actor });
  }
  expect(context.events.filter(e => e.type === 'resist')).toMatchObject([
    { actor: mage.id, level: 17, target: victim.id, success: false },
  ]);
  expect(context.events.filter(e => e.type === 'save')).toHaveLength(0);
  expect(victim.hp).toBe(300);
});

describe('partial saves', () => {
  it('leaves discomfort in place of flight on resisting Antipathy', () => {
    const target = { ...foe('subject', 100), alignment: 'neutral evil' as const, dexterity: 14 };
    trial(adept(['antipathy']), [target]).cast('antipathy', target.id);
    expect(target.statuses.map(s => s.id)).toContain('antipathy_discomfort');
    expect(target.statuses.map(s => s.id)).not.toContain('fear');
    expect(Effects.scores(target).dexterity).toBe(10);
  });
  it('requires a remaining effect and a reduced consequence', () => {
    const shout = Canon.abilities.shout!;
    expect(SpellFidelity.row('shout', 'shout', shout).save.verdict).toBe('exact');
    const damage = { ...shout, effects: shout.effects!.filter(e => e.kind === 'damage') };
    expect(SpellFidelity.row('shout', 'shout', damage).save.verdict).toBe('differs');
    expect(SpellFidelity.row('entangle', 'entangle').save.verdict).toBe('differs');
  });
});

describe('permanent magic', () => {
  it('keeps a permanent effect through both clocks until removed', () => {
    for (const id of ['baleful_polymorph', 'temporal_stasis', 'trap_the_soul', 'permanent_image', 'soul_bind']) {
      const mage = { ...adept([id]), strength: 90 }, victim = foe();
      if (id === 'soul_bind') { victim.hp = 0; }
      const target = id === 'permanent_image' ? mage : victim;
      const { cast, context } = trial(mage, [victim]);
      cast(id, target.id);
      const held = target.statuses.find(s => s.clock === 'until-removed');
      expect(held, id).toBeDefined();
      Effects.advance(target, 'owner-turn', context);
      Effects.advance(target, 'world-time', context);
      expect(target.statuses).toContain(held!);
      Dispel.counter(held!.id, target, context);
      expect(target.statuses).not.toContain(held!);
    }
  });
});

it('lets an unwilling subject resist a glamer before rolling Will', () => {
  const target = foe();
  target.statuses.push({ id: 'resistant_to_spells', remaining: 3, amount: 90 });
  const { cast, context } = trial(adept(['seeming']), [target]);
  cast('seeming', target.id);
  expect(target.statuses.some(s => s.id === 'veiled_face')).toBeFalse();
  expect(context.events.some(e => e.type === 'save' && e.target === target.id)).toBeFalse();
});

describe('prayers from shared lists', () => {
  it('uses Wisdom and the cleric tier for the two repulsions and the marks', () => {
    for (const [id, dc, status] of [['dismissal_divine', 20, ''], ['repulsion_divine', 23, 'rearward'],
      ['symbol_of_pain_divine', 21, 'symbol_pain'], ['symbol_of_sleep_divine', 21, 'enchanted_slumber'],
      ['soul_bind_divine', 25, 'soul_bound']] as const) {
      const priest = { ...adept([id]), classId: 'cleric', wisdom: 22, intelligence: 10 };
      const target = { ...foe(), ...!status && { summonedRounds: 8, summoner: 'other' } };
      if (status === 'soul_bound') { target.hp = 0; }
      const { cast, context } = trial(priest, [target]);
      cast(id, target.id);
      expect(context.events.find(e => e.type === 'save'), id).toMatchObject({ difficulty: dc });
      if (status) { expect(target.statuses.map(s => s.id), id).toContain(status); }
      else { expect(context.events.some(e => e.type === 'dismiss')).toBeTrue(); }
      expect(priest.slots![dc - 17]).toBe(1);
    }
  });
  it('spends the printed domain slot for each borrowed battle spell', () => {
    for (const id of ['disguise_self_divine', 'wind_wall_air', 'gaseous_form_divine', 'fire_shield_divine',
      'mislead_divine', 'protection_from_spells_divine', 'polymorph_any_object_divine', 'mages_disjunction_divine',
      'prismatic_sphere_divine']) {
      const priest = { ...adept([id]), classId: 'cleric', wisdom: 22 }, enemy = foe();
      const slot = Canon.abilities[id]!.spell!.level - 1;
      const before = priest.slots![slot]!;
      trial(priest, [enemy]).cast(id, id === 'polymorph_any_object_divine' ? enemy.id : priest.id);
      if (id === 'gaseous_form_divine') { expect(priest.statuses.map(s => s.id)).toContain('mist_body'); }
      expect(priest.slots![slot], id).toBe(before - 1);
    }
  });
  it('carries the cleric glyph and shelters a rank from arrows', () => {
    const priest = { ...adept(['glyph_of_warding_divine', 'wind_wall_divine']), classId: 'cleric', wisdom: 22 };
    const target = foe(), { cast } = trial(priest, [target]);
    cast('glyph_of_warding_divine');
    expect(priest.statuses.map(s => s.id)).toContain('warding_glyph');
    cast('wind_wall_divine', target.id);
    expect(Effects.modifiers(target).noMissiles).toBeTrue();
    expect(priest.slots![2]).toBe(0);
  });
});

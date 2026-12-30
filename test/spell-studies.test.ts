import { adept, content, foe, lookup, trial } from './support/spell-trial';
import { describe, expect, it } from 'bun:test';
import { SpellResistance } from '../src/rules/spell-resistance';
import { HitDicePool } from '../src/rules/hit-dice-pool';
import { Battle } from '../src/arena';
import { Content } from '../src/content';
import { Canon } from '../src/canon/canon';
import { ItemCatalog } from '../src/item-catalog';
import { AbilityUse } from '../src/ability-use';
import { Effects } from '../src/effects';
import { Expressions } from '../src/rules/expressions';
import { Advancement } from '../src/rules/advancement';
import { Creation } from '../src/rules/creation';
import { SpellFidelity } from '../src/cli/srd-spell-fidelity';
import { Summoning } from '../src/summoning';
import { CompanyChapters } from '../src/handbook/phb-company';
import studies from '../data/catalog/spell-studies.json';

describe('shared cleric lessons', () => {
  const cleric = (id: string) => ({ ...adept([id]), classId: 'cleric', wisdom: 22, intelligence: 10, strength: 80 });
  it('casts the two afflictions at cleric level three using Wisdom', () => {
    for (const [id, status] of [['cause_blindness_divine', 'blinded'], ['contagion_divine', 'disease']] as const) {
      const actor = cleric(id), target = foe(), { cast, context } = trial(actor, [target]);
      cast(id, target.id);
      expect(context.events.find(e => e.type === 'save')).toMatchObject({ difficulty: 19 });
      expect(target.statuses[0]).toMatchObject({ id: status, clock: 'until-removed' });
      expect(actor.slots!.slice(1, 4)).toEqual([2, 1, 2]);
    }
  });
  it('wards the chosen rank and lifts a curse without removing the circle', () => {
    for (const side of ['evil', 'good', 'law']) {
      const id = 'magic_circle_' + side + '_divine', actor = cleric(id);
      actor.abilities.push('remove_curse_divine');
      const ally = { ...foe('friend'), team: actor.team }, enemy = foe();
      const { cast, context } = trial(actor, [ally, enemy]);
      Effects.apply({ kind: 'apply', target: 'ally', status: 'cursed', duration: 3 }, ally, 0, context);
      expect(ally.statuses[0]?.id).toBe('cursed');
      cast(id, ally.id);
      cast('remove_curse_divine', ally.id);
      expect(ally.statuses.map(s => s.id)).toEqual(['warded_from_' + side]);
      expect(actor.statuses[0]?.id).toBe('warded_from_' + side);
      expect(enemy.statuses).toHaveLength(0);
      expect(actor.slots![2]).toBe(0);
    }
  });
  it('spares living creatures and undead with nine Hit Dice', () => {
    const id = 'undeath_to_death_divine', target = { ...foe('dead'), traits: ['undead'] };
    const large = { ...foe('large'), level: 9, traits: ['undead'] }, living = foe();
    trial(cleric(id), [living, large, target]).cast(id, target.id);
    expect([living.hp, large.hp, target.hp]).toEqual([300, 300, 0]);
  });
});

describe('the lessons of the minor schools', () => {
  it('takes a single step out of a snare, lights an ally and opens a way out for the company', () => {
    const mage = { ...adept(['short_step', 'daylight_arcane', 'dimension_door']), constitution: 50 };
    const friend = { ...adept([]), id: 'friend' };
    const { context, cast } = trial(mage, [friend, foe()]);
    Effects.apply({ kind: 'apply', target: 'self', status: 'entangled', duration: 3 }, mage, 0, context);
    expect(mage.statuses.some(s => s.id === 'entangled')).toBe(true);
    cast('short_step');
    expect(context.events.find(e => e.type === 'check')).toMatchObject({ skill: 'concentration', success: true });
    expect(mage.statuses.some(s => s.id === 'entangled')).toBe(false);
    expect(mage.statuses.find(s => s.id === 'displaced')?.remaining).toBe(1);
    expect(context.retreat).toBe(false);
    cast('daylight_arcane', 'friend');
    expect(friend.statuses.find(s => s.id === 'lit')?.remaining).toBe(17);
    cast('dimension_door');
    expect(context.retreat).toBe(true);
  });
  it('saves against a shout once for damage, deafness and stun', () => {
    const hear = (id: string, constitution: number) => {
      const listener = foe('foe', 1, constitution);
      trial(adept([id]), [listener]).cast(id, 'foe');
      return { harm: 300 - listener.hp, deaf: listener.statuses.find(s => s.id === 'deafened')?.remaining ?? 0,
        stunned: listener.statuses.some(s => s.id === 'stun') };
    };
    for (const spell of ['shout', 'greater_shout']) {
      const full = hear(spell, 1), saved = hear(spell, 100), greater = spell === 'greater_shout';
      expect(full.harm).toBeGreaterThan(0);
      expect(full.deaf).toBeGreaterThan(0);
      expect(full.stunned).toBe(greater);
      expect(saved).toEqual({ harm: Math.floor(full.harm / 2), deaf: greater ? Math.floor(full.deaf / 2) : 0,
        stunned: false });
    }
  });
});

describe('the remaining Orsino spells and SRD words', () => {
  it('lights one companion for a minute without blinding anyone', () => {
    const friend = { ...adept([]), id: 'friend' }, enemy = foe();
    trial(adept(['dancing_lights'], 1), [friend, enemy]).cast('dancing_lights', 'friend');
    const lights = friend.statuses.find(s => s.id === 'lit')!;
    expect(lights.remaining).toBe(10);
    expect(lights.clock).toBeUndefined();
    expect(enemy.statuses).toEqual([]);
  });
  it('caps a green ray and leaves five dice on a Fortitude save', () => {
    for (const [constitution, level, dice] of [[1, 12, 24], [1, 20, 40], [90, 12, 5]] as const) {
      const victim = foe('foe', 1, constitution), beam = trial(adept(['disintegrate'], level), [victim], 'core');
      beam.cast('disintegrate', victim.id);
      expect(beam.context.events.find(e => e.type === 'save')).toMatchObject({
        kind: 'fortitude', success: constitution > 1, difficulty: 22 });
      expect(300 - victim.hp).toBeGreaterThanOrEqual(dice);
      expect(300 - victim.hp).toBeLessThanOrEqual(6 * dice);
    }
  });
  it('reduces Disintegrate to five dice when a natural twenty falls short of the DC', () => {
    const victim = foe(), beam = trial(adept(['disintegrate'], 12), [victim]);
    beam.cast('disintegrate', victim.id);
    expect(beam.context.events.find(e => e.type === 'save')).toMatchObject({
      kind: 'fortitude', die: 20, base: 2, rolled: 17, success: true, difficulty: 22 });
    expect(300 - victim.hp).toBeGreaterThanOrEqual(5);
    expect(300 - victim.hp).toBeLessThanOrEqual(30);
  });
  it('kills a living target on a failed save and deals bounded harm on a success', () => {
    const weak = foe(), strong = foe('strong', 1, 90);
    for (const victim of [weak, strong]) {
      trial(adept(['finger_of_death']), [victim]).cast('finger_of_death', victim.id);
    }
    expect(weak.hp).toBe(0);
    expect(300 - strong.hp).toBeGreaterThanOrEqual(20);
    expect(300 - strong.hp).toBeLessThanOrEqual(35);
  });
  it('strikes each foe with hail and cold without a save', () => {
    const enemies = [foe(), foe('soldier')], storm = trial(adept(['ice_storm']), enemies);
    storm.cast('ice_storm', 'foe');
    for (const victim of enemies) {
      const hits = storm.context.events.filter(e => e.type === 'damage' && e.target === victim.id);
      expect(hits).toHaveLength(2);
      expect(300 - victim.hp).toBeGreaterThanOrEqual(5);
      expect(300 - victim.hp).toBeLessThanOrEqual(30);
    }
    expect(storm.context.events.some(e => e.type === 'save')).toBe(false);
  });
  it('puts destructible figments around a friend and lets a melee approach provoke the field', () => {
    for (const [id, images] of [['minor_image', 1], ['image', 2]] as const) {
      const friend = { ...adept([]), id: 'friend' };
      trial(adept([id]), [friend]).cast(id, friend.id);
      expect(friend.statuses.find(s => s.images)).toMatchObject({ images, remaining: images + 1 });
    }
    const mage = adept(['electrostatic_field']), enemy = foe();
    const { cast, context } = trial(mage, [enemy]);
    cast('electrostatic_field');
    enemy.abilities = ['melee'];
    AbilityUse.perform(lookup('melee'), mage.id, new Expressions('spark'), { ...context, actor: enemy });
    expect(enemy.hp).toBeLessThanOrEqual(280);
    expect(enemy.hp).toBeGreaterThanOrEqual(259);
  });
  it('gives a willing ally a bear form, changes a foe into a sheep and can undo both', () => {
    const friend = { ...adept([]), id: 'friend' }, victim = foe();
    const { cast } = trial(adept(['polymorph', 'heteraeos']), [friend, victim]);
    cast('polymorph', 'friend');
    expect(friend.statuses.find(s => s.id === 'polymorphed')?.remaining).toBe(170);
    expect(Effects.scores(friend)).toMatchObject({ strength: 19, dexterity: 13, constitution: 15 });
    cast('heteraeos', 'foe');
    expect(victim.statuses.some(s => s.id === 'sheep_form')).toBe(true);
    for (const f of [friend, victim]) {
      const target = { ...f, team: victim.team };
      trial(adept(['demorph']), [target]).cast('demorph', target.id);
      expect(target.statuses.some(s => ['polymorphed', 'sheep_form'].includes(s.id))).toBe(false);
    }
  });
  it('checks temporary spell resistance once, using the stronger of native and granted protection', () => {
    const pixie = { ...content.creature('pixie', 'pix', 'fighters', 1), hp: 300, maxHp: 300 };
    expect(SpellResistance.of(pixie)).toBe(15);
    trial(adept(['spell_resistance']), [pixie]).cast('spell_resistance', 'pix');
    expect(SpellResistance.of(pixie)).toBe(29);
    expect(pixie.statuses.find(s => s.id === 'resistant_to_spells')?.remaining).toBe(170);
    const target = { ...pixie, team: foe().team };
    const storm = trial(adept(['ice_storm'], 7), [target]);
    storm.cast('ice_storm', target.id);
    expect(storm.context.events.filter(e => e.type === 'resist')).toHaveLength(1);
    expect(target.hp).toBe(300);
    pixie.statuses = [];
    expect(SpellResistance.of(pixie)).toBe(15);
  });
  it('uses current hit points to pick exactly one band of each power word, with no save', () => {
    for (const [id, cap] of [['power_word_stun', 150], ['power_word_blind', 200], ['power_word_kill', 100],
      ['power_word_stun_divine', 150], ['power_word_blind_divine', 200], ['death', 100]] as const) {
      for (const hp of [50, 51, 100, 101, cap, cap + 1]) {
        const mage = adept([id]), victim = { ...foe(), hp }, play = trial(mage, [victim]);
        const offered = HitDicePool.aims(lookup(id), mage, [victim], [mage, victim]);
        expect(offered.length, id).toBe(hp <= cap ? 1 : 0);
        if (hp > cap) { continue; }
        play.cast(id, victim.id);
        expect(play.context.events.some(e => e.type === 'save')).toBe(false);
        if (cap === 100) { expect(victim.hp).toBe(0); continue; }
        const held = victim.statuses.filter(s => s.id === (cap === 150 ? 'stun' : 'blinded'));
        expect(held, id).toHaveLength(1);
        const low = hp <= 50, mid = hp <= 100;
        if (cap === 200 && low) {
          expect(held[0]).toMatchObject({ clock: 'until-removed', dispellable: true });
          expect(Effects.lasting(held[0]!)).toBe(true);
          continue;
        }
        const min = cap === 150 ? (low ? 4 : mid ? 2 : 1) : (mid ? 20 : 2);
        const max = cap === 150 ? min * 4 : (mid ? 50 : 5);
        expect(held[0]!.remaining).toBeGreaterThanOrEqual(min);
        expect(held[0]!.remaining).toBeLessThanOrEqual(max);
      }
    }
  });
});

describe('specialist studies', () => {
  it('includes the printed domain spell in the three studies at every playable tier', () => {
    const domains = { life: 'Healing', death: 'Death', chaos: 'Chaos', law: 'Law', light: 'Sun', nature: 'Animal',
      war: 'War', storm: 'Air', ocean: 'Water', knowledge: 'Knowledge', magic: 'Magic', trickery: 'Trickery',
      travel: 'Travel', hospitality: 'Protection' };
    const mapped = new Set(Object.values(SpellFidelity.map));
    let covered = 0;
    for (const [key, domain] of Object.entries(domains)) {
      for (const [title, source] of Object.entries(SpellFidelity.spells)) {
        const level = source.levels[domain];
        if (!level || !mapped.has(title)) { continue; }
        const tier = studies[key as keyof typeof studies][level]!;
        expect(tier.map(id => SpellFidelity.map[id]), domain + ' ' + level).toContain(title);
        covered++;
      }
    }
    expect(covered).toBeGreaterThanOrEqual(85);
  });
  it('teaches three playable source spells per rank in every school and domain', () => {
    const seen = new Set<string>();
    for (const calling of ['mage', 'cleric']) {
      for (const way of Canon.classes[calling]!.specializations!) {
        const access = Canon.traits[way]!.spellAccess!, key = access.school ?? access.domain!;
        if (access.subschool || key === 'all') { continue; }
        const tiers = studies[key as keyof typeof studies];
        expect(tiers, way).toHaveLength(10);
        const entry = CompanyChapters.trait(way, way, 'specialization');
        const lessons = entry.facts!.find(([label]) => label === 'Lessons')![1];
        for (const [level, ids] of tiers.entries()) {
          expect(lessons).toContain(level + ' · ' + Canon.abilities[ids[0]!]!.name);
          expect(entry.refs).toContain('ability:' + ids[0]);
        }
        seen.add(key);
        const student = content.createCreature(ItemCatalog.canon, way, {
          raceId: 'human', classId: calling, traits: [way], level: 17 });
        student.state.advances = { spells: 1, qualities: 0 };
        const available = new Set([...student.base.abilities, ...student.state.learnedAbilities,
          ...Advancement.learnable(student)]);
        for (const [level, ids] of tiers.entries()) {
          expect(new Set(ids).size, key).toBe(3);
          expect(new Set(ids.map(id => lookup(id).name)).size, key).toBe(3);
          const book = Creation.spellbook(access.tradition, level, key);
          for (const id of ids) {
            const a = Canon.abilities[id]!;
            expect(book, key).toContain(id);
            expect(available.has(id), way + ' ' + id).toBe(true);
            expect(!!(a.source?.orsino || SpellFidelity.map[id]), id).toBe(true);
            if (!lookup(id).effects.length) {
              expect(a.world, id).toBeTrue();
              expect(ids[0]).not.toBe(id);
              expect(SpellFidelity.identities[id], id).toBeDefined();
            }
          }
        }
      }
    }
    expect(seen.size).toBe(26);
  });
});

describe('escape from Maze', () => {
  it('spends a whole turn escaping Maze with Intelligence and no initial save', () => {
    const victim = { ...foe(), intelligence: 50 }, mage = adept(['maze', 'wait']);
    const b = new Battle({ id: 'escape', combatants: [mage, victim], abilities: Content.abilities }, 'maze', 60);
    b.step(b.legalCommands().find(c => c.ability === 'maze')!);
    const checks = b.events.filter(e => e.type === 'check');
    expect(checks).toHaveLength(1);
    expect(checks[0]).toMatchObject({ actor: victim.id, stat: 'intelligence', modifier: 20,
      difficulty: 20, success: true });
    expect(b.events.some(e => e.type === 'save')).toBe(false);
    expect(b.events.some(e => e.type === 'skip' && e.actor === victim.id)).toBe(true);
    expect(b.events.some(e => e.type === 'expire' && e.detail === 'mazed')).toBe(true);
    expect(b.state.actor).toBe(mage.id);
    expect(SpellFidelity.row('maze', 'maze').grades.resolution).toBe('pass');
  });
  it('lets a trapped foe try each round and returns it after the hundredth failure', () => {
    const victim = { ...foe('lost', 90), intelligence: 1, level: 20 }, mage = adept(['maze', 'wait']);
    const b = new Battle({ id: 'lost', combatants: [mage, victim], abilities: Content.abilities }, 'maze', 300);
    b.step(b.legalCommands().find(c => c.ability === 'maze')!);
    for (let round = 1; round < 100; round++) {
      expect(b.state.actor).toBe(mage.id);
      expect(b.state.combatants.find(f => f.id === victim.id)!.statuses.some(s => s.id === 'mazed')).toBe(true);
      b.step(b.legalCommands().find(c => c.ability === 'wait')!);
    }
    const checks = b.events.filter(e => e.type === 'check');
    expect(checks).toHaveLength(100);
    expect(checks.every(c => !c.success && c.modifier === -5)).toBe(true);
    expect(b.events.filter(e => e.type === 'expire' && e.detail === 'mazed')).toHaveLength(1);
    expect(b.state.combatants.find(f => f.id === victim.id)!.statuses.some(s => s.id === 'mazed')).toBe(false);
  });
  it('respects spell resistance and keeps shorter banishments free of escape rolls', () => {
    const victim = foe(), mage = adept(['maze']), { cast, context } = trial(mage, [victim]);
    victim.statuses.push({ id: 'resistant_to_spells', remaining: 4, amount: 80 });
    cast('maze', victim.id);
    expect(context.events.find(e => e.type === 'resist')).toMatchObject({ success: false });
    expect(victim.statuses.some(s => s.id === 'mazed')).toBe(false);
    Effects.condition({ kind: 'apply', target: 'enemy', status: 'mazed', duration: 2 }, victim, context);
    expect(victim.statuses.find(s => s.id === 'mazed')?.escape).toBeUndefined();
  });
  it('rejects an escape check without a lost turn or with an unknown ability', () => {
    const effect = { kind: 'apply', target: 'enemy', status: 'mazed', duration: 2,
      escape: { stat: 'intelligence', difficulty: 20 } } as const;
    for (const bad of [{ ...effect, status: 'lit' }, { ...effect, clock: 'world-time' as const },
      { ...effect, escape: { stat: 'level', difficulty: 20 } }, { ...effect, escape: { stat: 'wisdom', difficulty: 0 } }]) {
      expect(() => Effects.validate(bad, [])).toThrow('escape check');
    }
  });
  it('reports the wrong escape difficulty even with a matching round limit', () => {
    const spell = structuredClone(Canon.abilities.maze!);
    const hold = spell.effects!.find(e => e.kind === 'apply')!;
    hold.escape!.difficulty = 19;
    expect(SpellFidelity.row('maze', 'maze', spell).duration.verdict).toBe('differs');
  });
});

describe('high magic and its lesser forms', () => {
  it('allows one private action for Borrowed Moment and 1d4+1 for Time Stop without touching a foe', () => {
    for (const id of ['quicksilver_soles', 'time_stop']) {
      const mage = adept([id, 'armor', 'magic_missile', 'wait']);
      const b = new Battle({ id, combatants: [mage, foe()], abilities: Content.abilities }, 'hourglass', 60);
      const action = (name: string) => b.legalCommands().find(c => c.ability === name && c.target === 'mage')!;
      const cast = b.step(action(id));
      const grant = cast.flatMap(e => e.type === 'status' && e.detail === 'timestopped' ? [e.amount!] : [])[0]!;
      expect(grant).toBeGreaterThanOrEqual(id === 'time_stop' ? 2 : 1);
      expect(grant).toBeLessThanOrEqual(id === 'time_stop' ? 5 : 1);
      for (let j = 0; j < grant; j++) {
        expect(b.state.actor).toBe('mage');
        expect(b.legalCommands().some(c => c.target !== 'mage' || c.ability === id)).toBe(false);
        b.step(action(j ? 'wait' : 'armor'));
      }
      expect(b.state.actor).toBe('foe');
      expect(b.state.combatants[0]!.statuses.some(s => s.id === 'timestopped')).toBe(false);
    }
  });
  it('draws a fresh impulse for a confused caster’s borrowed action after the last slot is spent', () => {
    const id = 'quicksilver_soles', mage = adept([id]);
    mage.statuses.push({ id: 'confused', remaining: 3 });
    mage.ready = [[id]]; mage.prepared = [[id]]; mage.maxSlots = [1]; mage.slots = [1];
    const b = new Battle({ id: 'moment', combatants: [mage, foe()], abilities: Content.abilities }, '0');
    expect(b.chosen().ability).toBe(id);
    b.step(b.chosen());
    expect(b.legalCommands().map(c => c.ability)).toEqual(['wait']);
    b.step(b.chosen());
    expect(b.state.actor).toBe('foe');
  });
  it('turns whole targeted spells up to the ward’s reserve, never an area or touch', () => {
    for (const [id, low, high] of [['spellcatchers_knot', 1, 1], ['spellturning', 7, 10],
      ['perfect_turning', 15, 15], ['shadow_form', 6, 6]] as const) {
      const mage = adept([id]), enemy = { ...adept(['magic_missile']), team: 'goblins' as const, id: 'foe' };
      const { cast, context } = trial(mage, [enemy]);
      cast(id);
      const ward = mage.statuses.find(s => Canon.conditions[s.id]?.turnSpells)!;
      const reserve = ward.amount!;
      expect(reserve).toBeGreaterThanOrEqual(low);
      expect(reserve).toBeLessThanOrEqual(high);
      context.actor = enemy;
      cast('shocking_grasp', 'mage');
      cast('fireball', 'mage');
      expect(ward.amount).toBe(reserve);
      const before = mage.hp, caster = enemy.hp;
      enemy.ready![0] = ['magic_missile'];
      enemy.slots![0] = 1;
      cast('magic_missile', 'mage');
      expect(mage.hp).toBe(before);
      expect(caster - enemy.hp).toBeGreaterThanOrEqual(10);
      expect(context.events.filter(e => e.type === 'damage' && e.target === enemy.id)).toHaveLength(5);
      expect(ward.amount).toBe(reserve - 1);
      expect(mage.statuses.includes(ward)).toBe(reserve > 1);
    }
  });
  it('sustains Implosion against four different bodies for one slot, until the caster breaks off', () => {
    const mage = adept(['implosion', 'wait']);
    mage.ready![8] = ['implosion'];
    mage.slots![8] = 1;
    const victims = [foe('a', 1, 100), foe('b'), foe('c'), foe('d'), foe('e')];
    const { cast } = trial(mage, victims);
    cast('implosion', 'a');
    expect(victims[0]!.hp).toBe(300);
    expect(mage.ready![8]).toEqual([]);
    expect(() => cast('implosion', 'a')).toThrow('Already targeted');
    for (const v of victims.slice(1, 4)) { cast('implosion', v.id); expect(v.hp).toBe(0); }
    expect(() => cast('implosion', 'e')).toThrow('No ready slot');
    const priest = adept(['implosion', 'wait']), play = trial(priest, [foe('a'), foe('b')]);
    play.cast('implosion', 'a');
    expect(priest.channel?.remaining).toBe(3);
    play.cast('wait');
    expect(priest.channel).toBeUndefined();
    play.cast('implosion', 'b');
    expect(priest.ready![8]).toEqual([]);
  });
  it('asks each victim to disbelieve before testing Fortitude against the phantasm', () => {
    for (const spell of ['weird', 'phantasmal_killer']) {
      const victims = [foe('safe', 100), foe('hurt', 1, 100), foe('lost')];
      const { cast, context } = trial(adept([spell]), victims);
      if (spell === 'weird') { cast(spell, 'safe'); }
      else {
        for (const v of victims) { context.free = true; cast(spell, v.id); }
      }
      const saves = (id: string) => context.events.flatMap(e => e.type === 'save' && e.target === id ? [e.kind] : []);
      expect(saves('safe')).toEqual(['will']);
      expect(saves('hurt')).toEqual(['will', 'fortitude']);
      expect(victims[0]!.hp).toBe(300);
      expect(victims[1]!.hp).toBeGreaterThanOrEqual(282);
      expect(victims[1]!.hp).toBeLessThanOrEqual(297);
      expect(victims[1]!.statuses.some(s => s.id === 'stun')).toBe(spell === 'weird');
      expect(victims[2]!.hp).toBe(0);
    }
  });
  it('limits the lesser hold to one foe for one round and lets every held creature save again', () => {
    for (const id of ['knotted_shadow', 'hold_person_arcane', 'hold_monster', 'hold_monster_law',
      'hold_person_mass', 'hold_monster_mass']) {
      const victims = [foe(), foe('other')], { cast } = trial(adept([id]), victims);
      cast(id, 'foe');
      const held = victims.flatMap(f => f.statuses.filter(s => s.id === 'paralyzed'));
      expect(held, id).toHaveLength(id.endsWith('_mass') ? 2 : 1);
      expect(held[0]!.remaining).toBe(id === 'knotted_shadow' ? 1 : 17);
      expect(held[0]!.again?.kind).toBe('will');
    }
  });
  it('spends Stoneskin only against physical harm stopped, including a short final reduction', () => {
    const mage = adept(['stoneskin']), { cast, context } = trial(mage, [foe()]);
    context.castingLevel = 17;
    cast('stoneskin');
    const skin = mage.statuses.find(s => s.id === 'stoneskin')!;
    expect(skin).toMatchObject({ remaining: 17, clock: 'world-time', amount: 150 });
    const strike = (amount: number, tags?: string[]) =>
      Effects.damage(mage, { type: 'slashing', amount, tags }, context);
    strike(8, ['adamantine']);
    expect(skin.amount).toBe(150);
    strike(7);
    expect(skin.amount).toBe(143);
    for (let j = 0; j < 14; j++) { strike(10); }
    expect(skin.amount).toBe(3);
    strike(10);
    expect(mage.hp).toBe(185);
    expect(mage.statuses).not.toContain(skin);
  });
  it('grants a dragon’s hide, strength, flight and fire resistance for ten minutes a level', () => {
    const mage = adept(['shapechange']), strength = Effects.scores(mage).strength;
    trial(mage, [foe()]).cast('shapechange');
    expect(Effects.scores(mage).strength).toBe(strength + 12);
    expect(Effects.modifiers(mage).hide).toBe(8);
    expect(Effects.modifiers(mage).resistances?.fire).toBe(1);
    expect(mage.statuses.find(s => s.id === 'shapechanged')!.remaining).toBe(1700);
    expect(Effects.modifiers(mage).evasion).toBe(20);
  });
  it('calls one bounded ally on both lists and dismisses it after the last full round', () => {
    const spells = Object.entries(SpellFidelity.map).filter(([, k]) => k.startsWith('summon-monster-'));
    expect(spells).toHaveLength(18);
    for (const [id] of spells) {
      const level = lookup(id).spell!.level, mage = adept([id], level * 2 - 1);
      const { cast, context } = trial(mage, [foe()]);
      cast(id);
      const ally = context.fighters.find(f => f.summoner === mage.id)!;
      expect(ally.level).toBe(mage.level);
      expect(ally.team).toBe(mage.team);
      for (let i = 0; i < mage.level; i++) { Summoning.tick(context); }
      expect(context.fighters).toContain(ally);
      Summoning.tick(context);
      expect(context.fighters).not.toContain(ally);
      expect(context.events.at(-1)).toMatchObject({ type: 'dismiss', target: ally.id });
    }
  });
});


describe('sustained magic', () => {
  it('tests concentration on actual injury and loses the rest of Implosion on failure', () => {
    const mage = { ...adept(['implosion']), constitution: 12 };
    mage.ready![8] = ['implosion'];
    mage.slots![8] = 1;
    const { cast, context } = trial(mage, [foe('a'), foe('b')]);
    cast('implosion', 'a');
    const dice = new Expressions('injury');
    context.expressions = dice;
    dice.numberAt = () => 20;
    const wound = (amount: number) => Effects.damage(mage, { type: 'true', amount, triggers: false }, context);
    mage.statuses.push({ id: 'protected_from_fire', remaining: 1, absorbs: { fire: 12 } });
    Effects.damage(mage, { amount: 12, type: 'fire', triggers: false }, context);
    const checks = () => context.events.filter(e => e.type === 'check' && e.skill === 'concentration');
    expect(checks()).toHaveLength(0);
    wound(2);
    expect(mage.channel?.remaining).toBe(3);
    wound(3);
    expect(mage.channel).toBeUndefined();
    expect(checks()).toMatchObject([{ difficulty: 21, rolled: 21, success: true },
      { difficulty: 22, rolled: 21, success: false }]);
    expect(() => cast('implosion', 'b')).toThrow('No ready slot');
  });
});

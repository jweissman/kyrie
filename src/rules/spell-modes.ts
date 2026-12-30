import type { ArenaAbility } from 'kyr-lang';
import { Bestiary } from '../ports/bestiary';
import { Conditions } from '../ports/conditions';
import { AbilityIndex } from './ability-index';
import { SummonChoices } from './summon-choices';
import { Amounts } from './amounts';
import { RuleConstants } from '../ports/rule-constants';

// A choice made when casting, never a second spell to learn. Each service names a kind,
// its Hit Dice in the local bestiary and the number called for one battle.
const calls: Readonly<Record<string, [string, number, number]>> = {
  deva: ['deva', 12, 1], solar: ['solar', 22, 1], balor: ['balor', 20, 1],
  archons: ['archon', 6, 2], three_archons: ['archon', 6, 3], mephits: ['mephit', 3, 5],
};
const lesser = ['restoration', 'greater_dispel_magic', 'greater_heroism', 'invisibility_greater', 'cone_of_cold',
  'chain_lightning', 'remove_curse_divine'];
const evocations = ['magic_missile', 'lightning_bolt', 'scorching_ray', 'ice_storm'];
const bodies: Readonly<Record<string, [string, string]>> = {
  spider: ['Spider', 'climbing'], wolf: ['Wolf', 'woodcraft'], eagle: ['Eagle', 'flight, wayfinding and scouting'],
  mouse: ['Mouse', 'slipping through cracks'], shark: ['Shark', 'underwater breathing'],
  constrictor: ['Constrictor', 'climbing and a grasping bite'],
};
const summit = ['shapechange', 'shapechange_divine'];
const animals = ['bear', ...Object.keys(bodies)];
const changes = ['dragon', ...animals].map(body => 'become_' + body);
const energies = ['acid', 'cold', 'electric', 'sonic'];
const protection = ['protection_from_fire', 'protection_from_energy_arcane'];
const energySpells = ['resist_fire', 'resist_fire_arcane', 'resist_energy_mass', ...protection];
const variants: Readonly<Record<string, string[]>> = {
  magic_missile: ['split'], scorching_ray: ['split'],
  dispel_magic: ['area'], dispel_magic_divine: ['area'],
  greater_dispel_magic: ['area'], greater_dispel_magic_divine: ['area'],
  ...Object.fromEntries(energySpells.map(id => [id, energies])),
  dimension_hop: ['rear'], dimension_step: ['rear'],
  align_weapon: ['evil', 'lawful', 'chaotic'],
  polymorph: Object.keys(bodies),
  ...Object.fromEntries(summit.map(id => [id, [...animals, ...changes]])),
  shadow_evocation: evocations,
  greater_shadow_evocation: [...evocations, 'fireball', 'chain_lightning', 'delayed_blast_fireball'],
  shadow_conjuration: ['acid_splash'], greater_shadow_conjuration: ['acid_splash', 'summon_monster_iii'],
  shades: ['acid_splash', 'summon_monster_iii', 'summon_monster_vi'],
  planar_gate: Object.keys(calls), planar_gate_divine: Object.keys(calls), limited_wish: lesser,
  greater_wish: ['mass_heal', 'time_stop'],
  wish: [...lesser, 'heal', 'disintegrate', 'finger_of_death', 'irresistible_dance', 'horrid_wilting', 'banishment_divine'],
  miracle: [...lesser, 'heal', 'regenerate', 'destruction', 'finger_of_death', 'cure_critical_mass',
    'inflict_critical_wounds_mass', 'banishment_divine', 'greater_spell_immunity'],
};
const forms = Object.fromEntries(Object.entries(variants).flatMap(([id, options]) => options.map(option =>
  [id + '__' + option, { id, option }] as const)));
// Asked of everything one could do at every look at it, and true of a few alone.
const changing: Readonly<Record<string, string>> = Object.fromEntries(summit.flatMap(id =>
  changes.map(option => [id + '__' + option, id] as const)));
const prices: Readonly<Record<string, number>> = Object.fromEntries([...Object.keys(variants).map(id => [id, id, ''] as const),
  ...Object.entries(forms).map(([key, { id, option }]) => [key, id, option] as const)].flatMap(([key, id, option]) => {
  const price = id === 'wish' || id === 'greater_wish' ? 5000 : id === 'limited_wish' ? 300 : calls[option] ? 1000 : 0;
  return price ? [[key, price] as const] : [];
}));

export class SpellModes {
  private static readonly fieldModes = ['polymorph', ...summit, 'align_weapon', ...energySpells];
  static field(all: readonly ArenaAbility[]): readonly ArenaAbility[] {
    const index = AbilityIndex.of(all);
    if (index.field) { return index.field; }
    const extra = this.choices(this.fieldModes).flatMap(id => this.find(all, id) ?? []);
    const list = extra.length ? [...all, ...extra] : all;
    index.field = list;
    return list;
  }
  static summit(id: string) { return summit.includes(id); }
  static change(id = '') { return changing[id] as string | undefined; }
  private static status(body: string) {
    return body === 'dragon' ? 'shapechanged' : body === 'bear' ? 'polymorphed' : body + '_form';
  }
  private static dice(body: string) {
    const breed = Conditions.of(this.status(body))?.form?.breed;
    const hd = breed && Bestiary.variations[breed]?.hitDice;
    if (!hd) { throw new Error('No Hit Dice for ' + body); }
    const dice = Number(hd.split('d')[0]);
    if (!Number.isSafeInteger(dice) || dice < 1) { throw new Error('Invalid Hit Dice for ' + body); }
    return dice;
  }
  static bodies(id: string) {
    if (id !== 'polymorph' && !summit.includes(id)) { return; }
    const options = ['Bear (' + this.dice('bear') + ' HD, brawn)', ...Object.entries(bodies).map(([body, [name, gift]]) =>
      `${name} (${this.dice(body)} HD, ${gift})`)];
    if (summit.includes(id)) {
      return 'Change once on each later turn for ten minutes per caster level. Dragon (flight, scouting and fire immunity) · '
        + options.join(' · ') + '.';
    }
    return 'Choose a form for yourself or a living ally for one minute per caster level. '
      + 'The form cannot exceed your caster level or the subject’s Hit Dice. ' + options.join(' · ') + '.';
  }
  static label(a: Pick<ArenaAbility, 'id' | 'name'>) {
    if (summit.includes(a.id)) { return a.name + ' · Dragon'; }
    if (energySpells.includes(a.id)) { return a.name + ' · Fire'; }
    if (a.id === 'dimension_hop' || a.id === 'dimension_step') { return a.name + ' · Press'; }
    if (a.id === 'align_weapon') { return a.name + ' · Good'; }
    return a.id === 'polymorph' ? a.name + ' · Bear' : a.name;
  }
  static fieldChoices(known: string[]) {
    return this.choices(known.filter(id => this.fieldModes.includes(id)));
  }
  static fieldBase(id: string) {
    const base = this.base(id);
    return base && this.fieldModes.includes(base) ? base : id;
  }
  static has(id: string) { return Object.hasOwn(variants, id) || SummonChoices.has(id); }
  static choices(known: string[]): string[] {
    const out: string[] = [];
    for (const id of known) {
      if (SummonChoices.has(id)) {
        for (const choice of SummonChoices.choices(id)) { out.push(choice); }
        continue;
      }
      const modes = this.has(id) ? variants[id] : undefined;
      if (modes) { for (const mode of modes) { out.push(id + '__' + mode); } }
    }
    return out;
  }
  static copied(id: string) {
    const form = forms[id];
    return form && !['align_weapon', ...summit, ...energySpells, 'dimension_hop', 'dimension_step'].includes(form.id)
      && form.option !== 'area' && form.option !== 'split'
      && !bodies[form.option] && !calls[form.option] ? form.option : undefined;
  }
  static base(id: string) { return forms[id]?.id ?? SummonChoices.base(id); }
  static price(id = '') { return prices[id] ?? 0; }
  static available(actor: { experience?: number; level?: number }, id = '') {
    const price = this.price(id);
    if (!price) { return Infinity; }
    const level = actor.level ?? 0, floor = level > 1 ? RuleConstants.advancement.thresholds[level - 2] : 0;
    if (floor === undefined || (actor.experience ?? 0) - price < floor) { return 0; }
    const call = calls[forms[id]?.option ?? ''];
    if (call && (call[2] === 1 ? call[1] > 2 * level : call[1] * call[2] > level)) { return 0; }
    return Math.floor((actor.experience! - floor) / price);
  }
  private static shadow(base: ArenaAbility, copy: ArenaAbility, id: string): ArenaAbility | undefined {
    const spell = base.spell!, summoning = copy.effects.every(e => e.kind === 'summon');
    if (!copy.spell || copy.spell.level >= spell.level || copy.spell.tradition !== 'arcane'
      || !summoning && !copy.effects.every(e => e.kind === 'damage')) { return; }
    const difficulty = Amounts.of((10 + spell.level) + ' + floor((#castingScore - 10) / 2) + #bonusSpellDC');
    const description = 'Imitate ' + copy.name + '. A successful Will save reduces damage to ' + spell.shadow
      + '%.' + (summoning ? ' The creature has ' + spell.shadow + '% of its usual health.' : '');
    return { ...copy, id, name: base.name + ' · ' + copy.name, description,
      spell: { ...spell, instantaneous: copy.spell.instantaneous, resistance: !summoning },
      ...summoning ? {} : { resist: { kind: 'will', difficulty } },
      effects: copy.effects.map(e => e.save ? { ...e, save: { ...e.save, difficulty } } : e) };
  }
  private static split(base: ArenaAbility, id: string): ArenaAbility | undefined {
    const shot = base.effects[0];
    if (shot?.kind !== 'damage' || !shot.count || shot.target !== 'enemy') { return; }
    return { ...base, id, name: base.name + ' · Split',
      description: 'Alternate shots between the chosen foe and the first other visible foe.',
      effects: [{ ...shot, splitVolley: true }] };
  }
  private static animal(base: ArenaAbility, id: string, mode: { id: string; option: string }):
    ArenaAbility | undefined {
    if (this.change(id)) {
      const body = mode.option.slice('become_'.length), status = this.status(body);
      return { id, name: (body === 'eagle' ? 'Become an ' : 'Become a ') + body,
        description: 'Change once this turn without spending an action or slot. Keep the remaining time on Shapechange.',
        effects: [{ kind: 'apply', status, target: 'self', duration: 1 }] };
    }
    const body = mode.option === 'bear' ? ['Bear', 'brawn'] as const : bodies[mode.option];
    if (body) {
      const [name, gift] = body, status = this.status(mode.option), min = this.dice(mode.option);
      const self = summit.includes(mode.id);
      return { ...base, id, name: base.name + ' · ' + name,
        description: self ? 'Take ' + name.toLowerCase() + ' form for ten minutes per caster level. Gain ' + gift + '.'
          : `Give yourself or a living companion (${min} HD minimum) ${name.toLowerCase()} form. Gain ${gift} for one minute per caster level.`,
        effects: base.effects.map(e => e.kind === 'apply'
          ? { ...e, status, ...(self ? {} : { targetHitDice: { min } }) } : e) };
    }
  }
  private static choice(base: ArenaAbility, id: string, mode: { id: string; option: string }):
    ArenaAbility | undefined {
    if (mode.option === 'rear') {
      return { ...base, id, name: base.name + ' · Rear',
        effects: base.effects.map(e => e.kind === 'shift' ? { ...e, destination: 'rear' } : e) };
    }
    if (energySpells.includes(mode.id)) {
      const kind = mode.option === 'electric' ? 'electricity' : mode.option;
      const status = (protection.includes(mode.id) ? 'protected_from_' : 'ward_') + mode.option;
      return { ...base, id, name: base.name + ' · ' + kind[0]!.toUpperCase() + kind.slice(1),
        description: base.description?.replace('fire damage', kind + ' damage'),
        effects: base.effects.map(e => e.kind === 'apply' ? { ...e, status } : e) };
    }
    if (mode.id === 'align_weapon') {
      const name = mode.option.charAt(0).toUpperCase() + mode.option.slice(1);
      return { ...base, id, name: base.name + ' · ' + name,
        description: base.description?.replace('good', mode.option),
        effects: base.effects.map(e => e.kind === 'apply' ? { ...e, status: 'aligned_' + mode.option } : e) };
    }
  }
  static find(all: readonly ArenaAbility[], id: string): ArenaAbility | undefined {
    const original = SummonChoices.base(id);
    if (original) { return SummonChoices.find(all, id, original); }
    const mode = forms[id];
    if (!mode || !Object.hasOwn(forms, id)) { return; }
    const base = AbilityIndex.find(all, mode.id);
    if (!base?.spell) { return; }
    if (mode.option === 'split') { return this.split(base, id); }
    const choice = this.choice(base, id, mode);
    if (choice) { return choice; }
    if (mode.option === 'area') {
      const effect = base.effects[0];
      if (effect?.kind !== 'remove' || !effect.dispel) { return; }
      return { ...base, id, name: base.name + ' · Area', area: 'burst',
        description: 'Check each magical area in a rank and up to one spell on each other creature there, strongest first.',
        effects: [{ ...effect, target: 'enemies' }] };
    }
    const animal = this.animal(base, id, mode);
    if (animal) { return animal; }
    const call = calls[mode.option];
    if (call) {
      const [creature, level, n] = call;
      const gate = { ...base };
      delete gate.world;
      const name = n > 1 ? n + ' ' + creature + 's' : creature;
      return { ...gate, id, name: 'Gate · call ' + name,
        description: 'Call allies for one round per caster level. Costs 1000 XP.',
        effects: [{ kind: 'summon', creature, amount: Amounts.of(n), level, target: 'self',
          duration: Amounts.of('#castingLevel') }] };
    }
    const copy = AbilityIndex.find(all, mode.option);
    if (!copy?.spell || copy.world || copy.resist && !copy.spell.willingAllies) { return; }
    const level = base.spell.level;
    if (base.spell.shadow) { return this.shadow(base, copy, id); }
    // Miracle reaches cleric 8 and other lists 7. The wishes reach their own list one
    // level below the slot and other lists three levels below it.
    const same = copy.spell.tradition === base.spell.tradition;
    const gap = mode.id === 'greater_wish' ? 0 : same ? 1 : mode.id === 'miracle' ? 2 : 3;
    if (copy.spell.level > level - gap) { return; }
    const difficulty = Amounts.of((10 + level) + ' + floor((#castingScore - 10) / 2) + #bonusSpellDC');
    return { ...copy, id, name: base.name + ' · ' + copy.name,
      ...copy.resist ? { resist: { ...copy.resist, difficulty } } : {},
      spell: { ...base.spell, willingAllies: copy.spell.willingAllies,
        descriptors: copy.spell.descriptors, instantaneous: copy.spell.instantaneous,
        resistance: !!copy.spell.resistance },
      effects: copy.effects.map(e => e.save ? { ...e, save: { ...e.save, difficulty } } : e) };
  }
}

import { Caches, type ArenaAbility, type Effect } from 'kyr-lang';
import { Abilities } from '../ports/abilities';
import { Bestiary } from '../ports/bestiary';
import { AbilityIndex } from './ability-index';
import { Amounts } from './amounts';

type Call = Extract<Effect, { kind: 'summon' }>;
const tiers = ['', '', '_ii', '_iii', '_iv', '_v', '_vi', '_vii', '_viii', '_ix'];

// A lower list lends the kind and its encounter level. The original spell owns the slot and duration.
// Keep the local draw as the plain command. A named choice always calls one kind, even for a group.
export class SummonChoices {
  private static readonly family = /^summon_monster(?:_i{2,3}|_iv|_vi{0,3}|_ix)?(?:_divine)?$/;
  private static readonly undead = /^summon_undead_(?:i{1,3}|iv|v)$/;
  static has(id: string) { return id.startsWith('summon_') && (this.family.test(id) || this.undead.test(id)); }
  static base(id: string) {
    const at = id.indexOf('__call_');
    if (at > 0 && this.has(id.slice(0, at))) { return id.slice(0, at); }
  }
  private static list(base: string, tier: number) {
    if (this.undead.test(base)) { return 'summon_undead' + (tier === 1 ? '_i' : tiers[tier]); }
    return 'summon_monster' + tiers[tier] + (base.endsWith('_divine') ? '_divine' : '');
  }
  private static key(id: string, tier: number, creature: string) {
    return id + '__call_' + tier + '_' + creature.replaceAll('/', '__');
  }
  static hasGroup(id: string, level: number) {
    for (let tier = level - 1; tier > 0; tier--) {
      const call = Abilities.of(this.list(id, tier))?.effects?.[0];
      if (call?.kind === 'summon' && call.roster?.length) { return true; }
    }
    return false;
  }
  // Kept with the spell they are of: asked for at every look at what its caster could do.
  private static weigh(_: string, { choices }: { choices: readonly string[] }): number {
    return 64 * choices.length + 64;
  }
  private static readonly kept = Caches.make<string, { of: object; choices: readonly string[] }>({ layer: 'runtime',
    name: 'allies a summons may call', scope: 'process', weigh: SummonChoices.weigh });
  static choices(id: string): readonly string[] {
    const spell = Abilities.of(id);
    if (!spell) { return []; }
    const had = this.kept.peek(id);
    if (had?.of === spell) { return had.choices; }
    const choices = this.listed(id, spell.spell?.level ?? 0);
    this.kept.set(id, { of: spell, choices });
    return choices;
  }
  private static listed(id: string, level: number): string[] {
    const out: string[] = [];
    for (let tier = level; tier > 0; tier--) {
      const call = Abilities.of(this.list(id, tier))?.effects?.[0];
      if (call?.kind !== 'summon') { continue; }
      for (const kind of call.roster ?? []) { out.push(this.key(id, tier, kind)); }
    }
    return out;
  }
  static find(all: readonly ArenaAbility[], id: string, original: string): ArenaAbility | undefined {
    const base = AbilityIndex.find(all, original), own = base?.effects[0];
    const tier = Number(id.slice(original.length + '__call_'.length).split('_')[0]);
    if (!base?.spell || own?.kind !== 'summon' || !own.roster?.length
      || !Number.isInteger(tier) || tier < 1 || tier > base.spell.level) {
      return;
    }
    const source = AbilityIndex.find(all, this.list(original, tier))?.effects[0];
    if (source?.kind !== 'summon') { return; }
    const creature = source.roster?.find(k => this.key(original, tier, k) === id);
    if (!creature || !Bestiary.isSpecies(creature)) { return; }
    const gap = base.spell.level - tier;
    const counts = this.undead.test(original) ? ['1', '2', '4'] : ['1', '1d3', '1d4+1'];
    const count = counts[Math.min(2, gap)]!;
    const effect: Call = { kind: 'summon', target: 'self', creature, level: source.level,
      duration: own.duration, amount: Amounts.of(count) };
    const name = Bestiary.creature(creature).name;
    return { ...base, id, name: base.name + ' · ' + name + (gap ? ' × ' + count : ''),
      description: 'Call ' + name + ' × ' + count + ' for one round per caster level, within your summoning limit.',
      effects: [effect] };
  }
}

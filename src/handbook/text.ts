import { Canon } from '../canon/canon';
import { parseAbility } from 'kyr-lang';
import { EffectShadows } from '../ports/effects';
import { Content } from '../content';
import { ItemCatalog } from '../item-catalog';
import { MechanicsText, type Told } from '../presentation/mechanics-text';
import { PerkText } from '../presentation/perk-text';
import type { Proficiencies } from '../rules/catalog-schema';

// Small pieces of handbook text, each read from a definition: qualities, proficiencies, what an ability or a trait
// does. An ability the game cannot play is named as such wherever it is mentioned.
export class HandbookText {
  static attributes(a: Partial<Record<string, number>>): string {
    const parts = Object.entries(a).filter(([, v]) => v).map(([k, v]) => `${v! > 0 ? '+' : '−'}${Math.abs(v!)} ${k}`);
    return parts.join(', ') || '—';
  }
  static proficiency(p: Proficiencies): string {
    if (p.all) { return 'all'; }
    return [p.kinds?.length ? p.kinds.join(', ') : '', p.weights?.length ? `(${p.weights.join(', ')})` : ''].filter(Boolean).join(' ') || '—';
  }
  // An ability by name, marked when the game cannot play it.
  static ability(id: string): string {
    const a = Canon.abilities[Canon.resolve('abilities', id)];
    if (!a) { return id; }
    return a.unsupported ? `${a.name} (not playable)` : a.name;
  }
  // A divine spell that is an arcane one by the same name, to the same effect, says so, never told again (OR-9872).
  static twin(id: string): string | undefined {
    const own = Content.abilities.find(a => a.id === id);
    if (own?.spell?.tradition !== 'divine') { return undefined; }
    return Content.abilities.some(a => a.spell?.tradition === 'arcane' && a.name === own.name
      && JSON.stringify(a.effects) === JSON.stringify(own.effects)) ? 'As the arcane spell.' : undefined;
  }
  // What an executable ability does, from its typed effects.
  static mechanics(id: string, told?: Told): string | undefined {
    const runtime = Content.abilities.find(a => a.id === id);
    return runtime ? MechanicsText.full(runtime, undefined, told) : undefined;
  }
  static trait(id: string): string[] {
    const t = Canon.traits[Canon.resolve('traits', id)];
    if (!t) { return []; }
    // A one a perk of Mercy's throws again is said by its own sentence (PerkText.changes).
    const modifiers = MechanicsText.modifiers(t.perk ? { ...t.modifiers, rerollNaturalOnes: undefined }
      : t.modifiers ?? {});
    const perks = (t.perks ?? []).filter(p => p.environment || p.weapon || p.triggers || p.bonuses)
      .map(p => PerkText.of(p));
    const skills = (t.skills ?? []).map(s => Canon.skills[s]?.name.toLowerCase() ?? s);
    // A loadout's things, each by its name as the item catalog has it.
    const carried = (t.carries ?? []).map(kind => ItemCatalog.canon.find(kind)?.name ?? kind);
    return [...modifiers.length ? [`${this.capital(modifiers.join(', '))}.`] : [], ...perks,
      ...skills.length ? [`Skilled in ${skills.join(' and ')}.`] : [],
      ...carried.length ? [`Begins with: ${carried.join(', ')}.`] : []];
  }
  // What using an item does, said from the effect it is written as ("Heal (1d4 + 1) health to ally.").
  static use(effect: string): string {
    try { return MechanicsText.ability(parseAbility('use', 'Use', effect, EffectShadows.verb())).summary.replace(/\.$/, ''); }
    catch { return effect.replace(/\.$/, ''); }
  }
  static capital(s: string): string { return s.charAt(0).toUpperCase() + s.slice(1); }
}

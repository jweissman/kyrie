import { Defenses } from './rules/defenses';
import type { Fighter } from './model';
import { ModifierSet, type Modifiers } from './rules/modifiers';
import { CatalogPort } from './ports/catalog';
import { KindDefenses } from './kind-defenses';
import { Content } from './content';
import { ConditionAmount } from './rules/condition-amount';
import { FighterBody } from './rules/fighter-body';

// What a fighter's modifiers were gathered from, and what they came to.
interface Gathered {
  statuses: string[]; environment: Fighter['environment']; weapon: Fighter['equipment']['weapon'] | undefined;
  armor: Fighter['equipment']['armor']; worn: Fighter['equipment']['modifiers'] | undefined;
  body: Fighter['equipment']['body'];
  traits: Fighter['traits']; raceId: string; variations: Fighter['variations']; modifiers: Modifiers;
}
// As it was found last, and every way it has been gathered so far (the last few), which others made alike it share.
interface Kept { last?: Gathered; ways: Gathered[] }
// Orsino's gatherEffects: conditions held, the traits the creature has, its equipment and its kind's resistances,
// and those of what varies it (the frost's proof against cold, what the dead are hurt by).
// Gathered once for a fighter as it stands, and again whenever anything it is gathered from is not what it was: the
// conditions it holds (by name, as they are now), where it is, what it has in hand and wears, its traits, its kind and
// what varies it. The canon's conditions and traits never change. A forecast's trials had gathered them again for
// every fighter weighed as every target, a fifth of their time (OR-114). What is gathered is frozen, so that nothing
// changes what another reads.
// The ways it has stood before are kept as well: a fighter bleeds and stops, guards and drops the guard, strikes with
// each of its routine's weapons in turn, and stands each time as it did (OR-8587).
export class GatheredModifiers {
  private static readonly kept = new WeakMap<Fighter, Kept>();
  private static readonly most = 24;
  // One made from another (a fighter of a reckoning's next fight) stands as it did: what was gathered for either is
  // read by both.
  static alike(from: Fighter, to: Fighter): void {
    GatheredModifiers.kept.set(to, { ways: GatheredModifiers.record(from).ways });
  }
  static of(fighter: Fighter): Modifiers {
    const kept = GatheredModifiers.record(fighter);
    if (kept.last && GatheredModifiers.stands(kept.last, fighter)) { return kept.last.modifiers; }
    let found = kept.ways.find(way => GatheredModifiers.stands(way, fighter));
    if (!found) {
      found = GatheredModifiers.gathered(fighter);
      if (kept.ways.push(found) > GatheredModifiers.most) { kept.ways.shift(); }
    }
    kept.last = found;
    return found.modifiers;
  }
  private static record(fighter: Fighter): Kept {
    let kept = GatheredModifiers.kept.get(fighter);
    if (!kept) { GatheredModifiers.kept.set(fighter, kept = { ways: [] }); }
    return kept;
  }
  private static stands(way: Gathered, fighter: Fighter): boolean {
    const equipment = fighter.equipment as Fighter['equipment'] | undefined;
    return way.weapon === equipment?.weapon && GatheredModifiers.same(way.statuses, fighter.statuses)
      && way.environment === fighter.environment && way.armor === equipment?.armor && way.worn === equipment?.modifiers
      && way.body === FighterBody.of(fighter) && way.traits === fighter.traits && way.raceId === fighter.raceId
      && way.variations === fighter.variations;
  }
  private static gathered(fighter: Fighter): Gathered {
    const equipment = fighter.equipment as Fighter['equipment'] | undefined;
    return { statuses: fighter.statuses.map(s => GatheredModifiers.held(s)), environment: fighter.environment,
      weapon: equipment?.weapon, armor: equipment?.armor, worn: equipment?.modifiers, body: FighterBody.of(fighter),
      traits: fighter.traits, raceId: fighter.raceId, variations: fighter.variations,
      modifiers: GatheredModifiers.frozen(GatheredModifiers.gather(fighter)) };
  }
  // A condition held as its modifiers read it: by name, and by its amount where it has one.
  private static held(s: Fighter['statuses'][number]): string { return s.amount ? `${s.id}:${s.amount}` : s.id; }
  // Whether the conditions held are those gathered from, compared without making their names again (the string of them
  // had been made for every reading of every fighter's modifiers, a tenth of a fight's time: yard-1201).
  private static same(kept: readonly string[], now: Fighter['statuses']): boolean {
    if (kept.length !== now.length) { return false; }
    for (let i = 0; i < now.length; i++) { if (kept[i] !== GatheredModifiers.held(now[i]!)) { return false; } }
    return true;
  }
  private static supplement(fighter: Fighter, id: string) {
    return Math.max(0, 2 - fighter.statuses.filter(s => s.id === id).reduce((sum, s) => sum + (s.amount ?? 0), 0));
  }
  private static gather(fighter: Fighter): Modifiers {
    // Wings end with the form. A separate flight spell keeps its own clock and contributes only once.
    const held = new Set<string>(), statuses = Content.statuses;
    for (const s of fighter.statuses) {
      held.add(s.id);
      const movement = statuses[s.id]?.form?.movement;
      if (movement) { held.add(movement); }
    }
    const ids = [...held];
    const conditions = ids.map(id => {
      const condition = statuses[id];
      if (!condition || !Object.hasOwn(statuses, id)) { throw new Error(`Unknown status ${id}`); }
      const reduction = condition.modifiers.reduces;
      // What is left of one that stops so many points is the most it can stop; one spent by the harm stops as it did.
      const left = reduction && !reduction.spentBy ? fighter.statuses.find(s => s.id === id)?.amount : undefined;
      return reduction && left !== undefined && left < reduction.amount
        ? { ...condition.modifiers, reduces: { ...reduction, amount: left } } : condition.modifiers;
    });
    // What a condition laid with an amount adds for it (see ConditionAmount).
    const counted = fighter.statuses.filter(s => s.amount)
      .map(s => ConditionAmount.added(Content.statuses[s.id]?.perAmount, s));
    // Animalistic Power fills only the difference below a two-point enhancement on each score.
    const animal = ids.indexOf('animal_power');
    if (animal >= 0) {
      conditions[animal] = { attributes: {
        strength: this.supplement(fighter, 'strengthened'), dexterity: this.supplement(fighter, 'srd_agile'),
        constitution: held.has('srd_enduring') ? 0 : 2 } };
    }
    const at = { ...fighter.environment ? { environment: fighter.environment } : {},
      ...fighter.equipment?.weapon ? { weapon: fighter.equipment.weapon } : {},
      ...fighter.equipment?.armor ? { armor: fighter.equipment.armor } : {} };
    // Protection from Energy takes the whole hit before Resist Energy can help on a later hit.
    // An exhausted pool expires immediately. Other elements, equipment and innate defenses still apply.
    const wards = [...conditions, ...counted];
    if (fighter.statuses.some(s => s.absorbs)) {
      for (const [i, ward] of wards.entries()) {
        if (!ward.resist) { continue; }
        const free = Object.entries(ward.resist).filter(([type]) =>
          !fighter.statuses.some(s => s.absorbs?.[Defenses.key(s.absorbs, type)]));
        wards[i] = { ...ward, resist: Object.fromEntries(free) };
      }
    }
    const list: Modifiers[] = [...wards, ...CatalogPort.domain.passives(fighter.traits, at).modifiers,
      fighter.equipment?.modifiers ?? {}, ...KindDefenses.fractions(fighter)];
    // Energy drain takes a living creature's levels. Animation can change its nature during the fight.
    if (fighter.traits?.some(t => t === 'undead' || t === 'construct')
      || ['undead', 'construct'].includes(FighterBody.of(fighter)?.type ?? '')) {
      list.push({ immune: ['drain'] });
    }
    // Poison immunity also stops the wound's ability damage and delayed dose.
    if (FighterBody.of(fighter)?.defenses?.some(d => d.kind === 'immunity' && d.to.includes('poison'))) {
      list.push({ immune: ['poison'] });
    }
    // Keep darkness on the encounter. A spell can grant sight or be dispelled between two blows.
    const dark = ids.indexOf('in_the_dark');
    if (dark >= 0 && list.some(m => m.darkvision)) { list.splice(dark, 1); }
    const twice = ModifierSet.twice(list);
    return { ...ModifierSet.sum(list), ...Object.keys(twice).length ? { savesTwice: twice } : {} };
  }
  // Frozen through, as far as what it holds is its own (the turn-end harms it lists are the canon's own, and left be).
  private static frozen(m: Modifiers): Modifiers {
    for (const key of ['saves', 'attributes', 'resistances', 'immune', 'onTurnEnd', 'resist'] as const) {
      if (m[key]) { Object.freeze(m[key]); }
    }
    return Object.freeze(m);
  }
}

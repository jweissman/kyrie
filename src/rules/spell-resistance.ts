import { Conditions } from '../ports/conditions';
import { Effecting } from './effecting';
import type { EffectContext } from '../effect-context';
import { FighterBody } from './fighter-body';
import type { Fighter } from '../model';

// Spell resistance (the SRD's; engine-pressure.md §4's resist stage; the manifest's resist.spell): a spell that allows
// it (its `resistance`, as the SRD's "Spell Resistance: Yes") is checked once against each creature it would fall on
// that has some, after its attack lands (a touch's, a ray's) and before any save: the caster's d20 and casting level
// against the creature's spell resistance, its kind's (a typed defense, as a reduction is). A check that fails leaves
// that one wholly untouched by the spell, every effect of it; one that succeeds lets it fall as written. A creature
// with none is never checked. It is told as the caster's own try ("Eda's spell fails against the balor").
export class SpellResistance {
  // What a creature resists spells by: the best of the creature's own resistance and its wards.
  static of(fighter: Fighter, caster?: Fighter, descriptors?: readonly string[]): number {
    let best = 0;
    for (const d of FighterBody.defenses(fighter)) {
      if (d.kind === 'spellResistance') { best = Math.max(best, d.amount); }
    }
    const alignment = caster && fighter.statuses.length ? FighterBody.alignment(caster) : undefined;
    for (const held of fighter.statuses) {
      const ward = Conditions.of(held.id);
      if (ward?.aura && (alignment?.split(' ').includes(ward.aura.against)
        || descriptors?.includes(ward.aura.against))) {
        best = Math.max(best, ward.aura.resistance);
      }
      if (held.amount && ward?.spellResistance) { best = Math.max(best, held.amount); }
    }
    return best;
  }
  // Whether a spell that allows spell resistance gets past this one's: rolled once a casting for each creature.
  static overcomes(target: Fighter, context: EffectContext): boolean {
    const resisting = context.resisting;
    if (!resisting) { return true; }
    const known = resisting.get(target.id);
    if (known !== undefined) { return known; }
    const success = this.check(target, context);
    if (success !== undefined) { resisting.set(target.id, success); }
    return success ?? true;
  }
  // A ward acquired after an unopposed exposure can still occasion the first roll.
  static check(target: Fighter, context: EffectContext): boolean | undefined {
    const actor = context.actor;
    if (!actor || !context.expressions) { return; }
    // Allies accept a beneficial cast and lower their resistance for that cast alone.
    if (context.spellProfile?.willingAllies && actor.team === target.team) { return; }
    const difficulty = SpellResistance.of(target, actor, context.spellProfile?.descriptors);
    if (difficulty <= 0) { return; }
    const die = context.expressions.number('1d20'),
      level = Effecting.given.context(actor, context.castingLevel).castingLevel ?? actor.level;
    // Spell Penetration (the SRD's): what its caster holds is added to the throw.
    const rolled = die + level + (context.storedSpell ? 0 : Effecting.given.modifiers(actor).spellPenetration ?? 0);
    const success = rolled >= difficulty;
    context.events.push({ type: 'resist', turn: context.turn, actor: actor.id, target: target.id, die, level,
      rolled, difficulty, success });
    return success;
  }
}
